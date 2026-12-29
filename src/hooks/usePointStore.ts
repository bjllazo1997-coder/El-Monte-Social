import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_PROVIDERS,
  FREE_DAILY_POINTS,
  STARTER_ORDERS,
  STARTER_TRANSACTIONS,
  WELCOME_POINTS,
} from '../data/catalog';
import {
  BotScanRecord,
  CartItem,
  EmailAccount,
  ExternalProvider,
  GenuineCheckRecord,
  OrderItem,
  PaymentMethod,
  PointPack,
  ProviderAuditRecord,
  SavedSocialLink,
  SocialNetwork,
  WalletTransaction,
} from '../types';
import { MaskedDebitCard } from '../utils/debitCard';
import { buildDefaultAuditForProvider } from '../utils/qualityChecks';

const STORAGE_KEY = 'point_store_state_v1';
const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;

const STARTER_LINKS: SavedSocialLink[] = [
  {
    id: 'lnk-1',
    network: 'youtube',
    label: 'Canal principal YouTube',
    url: 'https://www.youtube.com/@tucanal',
    updatedAt: '2026-12-24T12:00:00Z',
  },
  {
    id: 'lnk-2',
    network: 'instagram',
    label: 'Perfil Instagram Reels',
    url: 'https://www.instagram.com/tuusuario/',
    updatedAt: '2026-12-24T12:05:00Z',
  },
  {
    id: 'lnk-3',
    network: 'tiktok',
    label: 'Cuenta TikTok',
    url: 'https://www.tiktok.com/@tuusuario',
    updatedAt: '2026-12-24T12:10:00Z',
  },
];

interface PersistedState {
  account: EmailAccount | null;
  recentEmails: EmailAccount[];
  pointsBalance: number;
  lastFreeClaimAt: number | null;
  cart: CartItem[];
  orders: OrderItem[];
  transactions: WalletTransaction[];
  savedLinks: SavedSocialLink[];
  savedCards: MaskedDebitCard[];
  providers: ExternalProvider[];
  preferredProviderByNetwork: Partial<Record<SocialNetwork, string>>;
  genuineChecks: GenuineCheckRecord[];
  botScans: BotScanRecord[];
  providerAudits: Record<string, ProviderAuditRecord>;
  orderSeq: number;
  txSeq: number;
}

const DEFAULT_PREFERRED_PROVIDERS: Partial<Record<SocialNetwork, string>> = {
  youtube: 'prov-youtube-studio',
  instagram: 'prov-meta-ads',
  facebook: 'prov-meta-ads',
  tiktok: 'prov-tiktok-promote',
  x: 'prov-x-ads',
  twitch: 'prov-twitch-ads',
  threads: 'prov-meta-ads',
  linkedin: 'prov-linkedin-ads',
  snapchat: 'prov-snapchat-ads',
  pinterest: 'prov-pinterest-ads',
  telegram: 'prov-telegram-ads',
  whatsapp: 'prov-meta-ads',
  discord: 'prov-discord-discovery',
  reddit: 'prov-reddit-ads',
  spotify: 'prov-spotify-ads',
  kick: 'prov-kick-creator',
};

const DEFAULT_STATE: PersistedState = {
  account: null,
  recentEmails: [],
  pointsBalance: WELCOME_POINTS,
  lastFreeClaimAt: null,
  cart: [],
  orders: STARTER_ORDERS,
  transactions: STARTER_TRANSACTIONS,
  savedLinks: STARTER_LINKS,
  savedCards: [],
  providers: DEFAULT_PROVIDERS,
  preferredProviderByNetwork: DEFAULT_PREFERRED_PROVIDERS,
  genuineChecks: [],
  botScans: [],
  providerAudits: buildInitialAudits(DEFAULT_PROVIDERS),
  orderSeq: 1042,
  txSeq: 203,
};

function buildInitialAudits(providers: ExternalProvider[]): Record<string, ProviderAuditRecord> {
  const map: Record<string, ProviderAuditRecord> = {};
  for (const provider of providers) {
    map[provider.id] = buildDefaultAuditForProvider(provider);
  }
  return map;
}

function mergeBuiltInProviders(saved: ExternalProvider[]): ExternalProvider[] {
  const byId = new Map(DEFAULT_PROVIDERS.map((p) => [p.id, p]));
  const updated = saved.map((item) => {
    const fresh = byId.get(item.id);
    if (!fresh || !item.isBuiltIn) return item;
    const mergedNetworks = Array.from(new Set([...item.networks, ...fresh.networks]));
    const mergedCategories = Array.from(new Set([...item.categories, ...fresh.categories]));
    return {
      ...item,
      name: fresh.name,
      websiteUrl: fresh.websiteUrl,
      verificationKind: fresh.verificationKind,
      humanOriginLabel: fresh.humanOriginLabel,
      qualityNote: fresh.qualityNote,
      networks: mergedNetworks,
      categories: mergedCategories,
    };
  });
  const existingIds = new Set(updated.map((p) => p.id));
  const missingBuiltIns = DEFAULT_PROVIDERS.filter((p) => !existingIds.has(p.id));
  return [...missingBuiltIns, ...updated];
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const mergedProviders =
      Array.isArray(parsed.providers) && parsed.providers.length > 0
        ? mergeBuiltInProviders(parsed.providers)
        : DEFAULT_PROVIDERS;
    const mergedPreferred =
      parsed.preferredProviderByNetwork && typeof parsed.preferredProviderByNetwork === 'object'
        ? { ...DEFAULT_PREFERRED_PROVIDERS, ...parsed.preferredProviderByNetwork }
        : DEFAULT_PREFERRED_PROVIDERS;
    const validAccount =
      parsed.account &&
      typeof parsed.account === 'object' &&
      typeof parsed.account.email === 'string' &&
      parsed.account.email.includes('@')
        ? parsed.account
        : null;
    const validRecent = Array.isArray(parsed.recentEmails)
      ? parsed.recentEmails.filter(
          (item): item is EmailAccount =>
            Boolean(item && typeof item.email === 'string' && item.email.includes('@')),
        )
      : [];
    return {
      account: validAccount,
      recentEmails: validRecent,
      pointsBalance:
        typeof parsed.pointsBalance === 'number' && Number.isFinite(parsed.pointsBalance)
          ? Math.max(0, Math.round(parsed.pointsBalance))
          : DEFAULT_STATE.pointsBalance,
      lastFreeClaimAt:
        typeof parsed.lastFreeClaimAt === 'number' ? parsed.lastFreeClaimAt : null,
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : DEFAULT_STATE.orders,
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : DEFAULT_STATE.transactions,
      savedLinks: Array.isArray(parsed.savedLinks) ? parsed.savedLinks : DEFAULT_STATE.savedLinks,
      savedCards: Array.isArray(parsed.savedCards) ? parsed.savedCards : [],
      providers: mergedProviders,
      preferredProviderByNetwork: mergedPreferred,
      genuineChecks: Array.isArray(parsed.genuineChecks) ? parsed.genuineChecks : [],
      botScans: Array.isArray(parsed.botScans) ? parsed.botScans : [],
      providerAudits: mergeAudits(mergedProviders, parsed.providerAudits),
      orderSeq: typeof parsed.orderSeq === 'number' ? parsed.orderSeq : DEFAULT_STATE.orderSeq,
      txSeq: typeof parsed.txSeq === 'number' ? parsed.txSeq : DEFAULT_STATE.txSeq,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function mergeAudits(
  providers: ExternalProvider[],
  saved: unknown,
): Record<string, ProviderAuditRecord> {
  const savedMap =
    saved && typeof saved === 'object' ? (saved as Record<string, ProviderAuditRecord>) : {};
  const result: Record<string, ProviderAuditRecord> = {};
  for (const provider of providers) {
    const existing = savedMap[provider.id];
    result[provider.id] =
      existing && existing.checks && existing.status
        ? existing
        : buildDefaultAuditForProvider(provider);
  }
  return result;
}

export interface PlaceOrderResult {
  ok: boolean;
  error?: string;
  orders?: OrderItem[];
}

export function usePointStore() {
  const [state, setState] = useState<PersistedState>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private mode failures gracefully.
    }
  }, [state]);

  const canClaimDailyFree =
    state.lastFreeClaimAt === null || Date.now() - state.lastFreeClaimAt >= DAILY_COOLDOWN_MS;

  const nextClaimAt =
    state.lastFreeClaimAt !== null ? state.lastFreeClaimAt + DAILY_COOLDOWN_MS : null;

  const addToCart = useCallback((item: Omit<CartItem, 'cartId'>) => {
    const cartId = `cart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setState((prev) => ({
      ...prev,
      cart: [...prev.cart, { ...item, cartId }],
    }));
  }, []);

  const removeFromCart = useCallback((cartId: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter((item) => item.cartId !== cartId),
    }));
  }, []);

  const clearCart = useCallback(() => {
    setState((prev) => ({ ...prev, cart: [] }));
  }, []);

  const placeSingleOrder = useCallback(
    (
      item: Omit<CartItem, 'cartId'>,
      paymentMethod: PaymentMethod,
      cardSummary?: string,
    ): PlaceOrderResult => {
      const effectiveMethod: PaymentMethod = item.priceCode === 'free' ? 'gratis' : paymentMethod;
      const pointsRequired = effectiveMethod === 'points' ? item.pointsCost : 0;

      if (effectiveMethod === 'points' && state.pointsBalance < pointsRequired) {
        return {
          ok: false,
          error: `Saldo insuficiente. Necesitas ${pointsRequired} pts y tienes ${state.pointsBalance} pts.`,
        };
      }

      const now = new Date().toISOString();
      const orderId = `PT-${state.orderSeq}`;
      const newOrder: OrderItem = {
        id: orderId,
        serviceId: item.serviceId,
        serviceTitle: item.serviceTitle,
        network: item.network,
        category: item.category,
        priceCode: item.priceCode,
        usdPaid: effectiveMethod === 'usd' ? item.usd : 0,
        pointsPaid: pointsRequired,
        paymentMethod: effectiveMethod,
        cardSummary: effectiveMethod === 'usd' ? cardSummary : undefined,
        quantityLabel: item.quantityLabel,
        targetUrl: item.targetUrl,
        providerId: item.providerId,
        providerName: item.providerName,
        audienceLabel: item.audienceLabel,
        targetRegion: item.targetRegion,
        niche: item.niche,
        customComments: item.customComments,
        estimatedTime: item.estimatedTime,
        progress: effectiveMethod === 'gratis' ? 20 : 12,
        status: 'en-cola',
        createdAt: now,
      };

      const newTx: WalletTransaction = {
        id: `TX-${state.txSeq}`,
        type: 'compra',
        concept:
          effectiveMethod === 'gratis'
            ? `Pedido ${orderId} · ${item.serviceTitle} (Plan Gratuito)`
            : effectiveMethod === 'points'
              ? `Pedido ${orderId} · ${item.serviceTitle} (${pointsRequired} pts)`
              : `Pedido ${orderId} · ${item.serviceTitle} ($${item.usd.toFixed(2)}${cardSummary ? ` · ${cardSummary}` : ''})`,
        pointsDelta: -pointsRequired,
        usdAmount: effectiveMethod === 'usd' ? item.usd : 0,
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        pointsBalance: Math.max(0, prev.pointsBalance - pointsRequired),
        orders: [newOrder, ...prev.orders],
        transactions: [newTx, ...prev.transactions],
        orderSeq: prev.orderSeq + 1,
        txSeq: prev.txSeq + 1,
      }));

      return { ok: true, orders: [newOrder] };
    },
    [state.orderSeq, state.pointsBalance, state.txSeq],
  );

  const checkoutCart = useCallback(
    (paymentMode: 'points' | 'usd', cardSummary?: string): PlaceOrderResult => {
      if (state.cart.length === 0) {
        return { ok: false, error: 'Tu carrito está vacío.' };
      }

      const totalPointsNeeded =
        paymentMode === 'points'
          ? state.cart.reduce(
              (sum, item) => sum + (item.priceCode === 'free' ? 0 : item.pointsCost),
              0,
            )
          : 0;

      if (paymentMode === 'points' && state.pointsBalance < totalPointsNeeded) {
        return {
          ok: false,
          error: `Te faltan ${totalPointsNeeded - state.pointsBalance} pts para pagar el carrito con Points.`,
        };
      }

      const now = new Date().toISOString();
      const createdOrders: OrderItem[] = [];
      const createdTxs: WalletTransaction[] = [];
      let nextOrderSeq = state.orderSeq;
      let nextTxSeq = state.txSeq;

      for (const item of state.cart) {
        const effectiveMethod: PaymentMethod = item.priceCode === 'free' ? 'gratis' : paymentMode;
        const pointsPaid = effectiveMethod === 'points' ? item.pointsCost : 0;
        const usdPaid = effectiveMethod === 'usd' ? item.usd : 0;
        const orderId = `PT-${nextOrderSeq++}`;

        createdOrders.push({
          id: orderId,
          serviceId: item.serviceId,
          serviceTitle: item.serviceTitle,
          network: item.network,
          category: item.category,
          priceCode: item.priceCode,
          usdPaid,
          pointsPaid,
          paymentMethod: effectiveMethod,
          cardSummary: effectiveMethod === 'usd' ? cardSummary : undefined,
          quantityLabel: item.quantityLabel,
          targetUrl: item.targetUrl,
          providerId: item.providerId,
          providerName: item.providerName,
          audienceLabel: item.audienceLabel,
          targetRegion: item.targetRegion,
          niche: item.niche,
          customComments: item.customComments,
          estimatedTime: item.estimatedTime,
          progress: effectiveMethod === 'gratis' ? 20 : 12,
          status: 'en-cola',
          createdAt: now,
        });

        createdTxs.push({
          id: `TX-${nextTxSeq++}`,
          type: 'compra',
          concept:
            effectiveMethod === 'gratis'
              ? `Pedido ${orderId} · ${item.serviceTitle} (Plan Gratuito)`
              : effectiveMethod === 'points'
                ? `Pedido ${orderId} · ${item.serviceTitle} (${pointsPaid} pts)`
                : `Pedido ${orderId} · ${item.serviceTitle} ($${usdPaid.toFixed(2)}${cardSummary ? ` · ${cardSummary}` : ''})`,
          pointsDelta: -pointsPaid,
          usdAmount: usdPaid,
          createdAt: now,
        });
      }

      setState((prev) => ({
        ...prev,
        pointsBalance: Math.max(0, prev.pointsBalance - totalPointsNeeded),
        cart: [],
        orders: [...createdOrders.reverse(), ...prev.orders],
        transactions: [...createdTxs.reverse(), ...prev.transactions],
        orderSeq: nextOrderSeq,
        txSeq: nextTxSeq,
      }));

      return { ok: true, orders: createdOrders };
    },
    [state.cart, state.orderSeq, state.pointsBalance, state.txSeq],
  );

  const claimDailyFreePoints = useCallback((): { ok: boolean; message: string } => {
    const nowMs = Date.now();
    if (state.lastFreeClaimAt !== null && nowMs - state.lastFreeClaimAt < DAILY_COOLDOWN_MS) {
      return {
        ok: false,
        message: 'Ya reclamaste tu bono gratuito de hoy. Vuelve cuando finalice el contador.',
      };
    }

    const nowIso = new Date(nowMs).toISOString();
    const newTx: WalletTransaction = {
      id: `TX-${state.txSeq}`,
      type: 'bono',
      concept: `Bono diario Plan Gratuito (+${FREE_DAILY_POINTS} Points)`,
      pointsDelta: FREE_DAILY_POINTS,
      usdAmount: 0,
      createdAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      pointsBalance: prev.pointsBalance + FREE_DAILY_POINTS,
      lastFreeClaimAt: nowMs,
      transactions: [newTx, ...prev.transactions],
      txSeq: prev.txSeq + 1,
    }));

    return {
      ok: true,
      message: `Se acreditaron ${FREE_DAILY_POINTS} Points gratuitos a tu billetera.`,
    };
  }, [state.lastFreeClaimAt, state.txSeq]);

  const rechargePoints = useCallback(
    (pack: PointPack, cardSummary?: string) => {
      const now = new Date().toISOString();
      const totalPts = pack.points + pack.bonusPoints;
      const newTx: WalletTransaction = {
        id: `TX-${state.txSeq}`,
        type: 'recarga',
        concept: `${pack.title} · $${pack.usd.toFixed(2)} (+${totalPts} Points)${cardSummary ? ` · ${cardSummary}` : ''}`,
        pointsDelta: totalPts,
        usdAmount: pack.usd,
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        pointsBalance: prev.pointsBalance + totalPts,
        transactions: [newTx, ...prev.transactions],
        txSeq: prev.txSeq + 1,
      }));
    },
    [state.txSeq],
  );

  const advanceOrderProgress = useCallback((orderId: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) => {
        if (order.id !== orderId || order.status === 'completado' || order.status === 'cancelado') {
          return order;
        }
        const nextProgress = Math.min(100, order.progress + 34);
        const nextStatus = nextProgress >= 100 ? 'completado' : 'en-proceso';
        return { ...order, progress: nextProgress, status: nextStatus };
      }),
    }));
  }, []);

  const cancelOrder = useCallback((orderId: string) => {
    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      if (!target || target.status === 'completado' || target.status === 'cancelado') {
        return prev;
      }

      const refundPoints =
        target.paymentMethod === 'points'
          ? target.pointsPaid
          : target.paymentMethod === 'usd'
            ? Math.round(target.usdPaid * 100)
            : 0;

      const updatedOrders = prev.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'cancelado' as const } : o,
      );

      if (refundPoints <= 0) {
        return { ...prev, orders: updatedOrders };
      }

      const refundTx: WalletTransaction = {
        id: `TX-${prev.txSeq}`,
        type: 'reembolso',
        concept: `Reembolso por cancelación · ${target.id} (${target.serviceTitle})`,
        pointsDelta: refundPoints,
        usdAmount: 0,
        createdAt: new Date().toISOString(),
      };

      return {
        ...prev,
        pointsBalance: prev.pointsBalance + refundPoints,
        orders: updatedOrders,
        transactions: [refundTx, ...prev.transactions],
        txSeq: prev.txSeq + 1,
      };
    });
  }, []);

  const updateCartItemUrl = useCallback((cartId: string, nextUrl: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.map((item) =>
        item.cartId === cartId ? { ...item, targetUrl: nextUrl } : item,
      ),
    }));
  }, []);

  const updateOrderUrl = useCallback((orderId: string, nextUrl: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) =>
        order.id === orderId ? { ...order, targetUrl: nextUrl } : order,
      ),
    }));
  }, []);

  const addSavedLink = useCallback(
    (network: SocialNetwork, label: string, url: string) => {
      const next: SavedSocialLink = {
        id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        network,
        label,
        url,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        savedLinks: [next, ...prev.savedLinks],
      }));
    },
    [],
  );

  const updateSavedLink = useCallback(
    (id: string, patch: { network?: SocialNetwork; label?: string; url?: string }) => {
      setState((prev) => ({
        ...prev,
        savedLinks: prev.savedLinks.map((item) =>
          item.id === id
            ? {
                ...item,
                ...patch,
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      }));
    },
    [],
  );

  const deleteSavedLink = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedLinks: prev.savedLinks.filter((item) => item.id !== id),
    }));
  }, []);

  const saveMaskedCard = useCallback((card: MaskedDebitCard) => {
    setState((prev) => {
      const exists = prev.savedCards.some(
        (c) => c.brand === card.brand && c.last4 === card.last4 && c.expiry === card.expiry,
      );
      if (exists) return prev;
      return {
        ...prev,
        savedCards: [card, ...prev.savedCards].slice(0, 4),
      };
    });
  }, []);

  const removeSavedCard = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedCards: prev.savedCards.filter((card) => card.id !== id),
    }));
  }, []);

  const addProvider = useCallback(
    (input: Omit<ExternalProvider, 'id' | 'isActive' | 'isBuiltIn'>) => {
      const next: ExternalProvider = {
        ...input,
        id: `prov-ext-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        isActive: true,
        isBuiltIn: false,
      };
      setState((prev) => ({
        ...prev,
        providers: [...prev.providers, next],
      }));
    },
    [],
  );

  const toggleProviderActive = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      providers: prev.providers.map((p) =>
        p.id === id ? { ...p, isActive: !p.isActive } : p,
      ),
    }));
  }, []);

  const deleteProvider = useCallback((id: string) => {
    setState((prev) => {
      const nextPrefs = { ...prev.preferredProviderByNetwork };
      for (const key of Object.keys(nextPrefs) as SocialNetwork[]) {
        if (nextPrefs[key] === id) {
          delete nextPrefs[key];
        }
      }
      return {
        ...prev,
        providers: prev.providers.filter((p) => p.id !== id || p.isBuiltIn),
        preferredProviderByNetwork: nextPrefs,
      };
    });
  }, []);

  const setPreferredProvider = useCallback((network: SocialNetwork, providerId: string) => {
    setState((prev) => ({
      ...prev,
      preferredProviderByNetwork: {
        ...prev.preferredProviderByNetwork,
        [network]: providerId,
      },
    }));
  }, []);

  const updateOrderProvider = useCallback(
    (orderId: string, providerId: string, providerName: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((order) =>
          order.id === orderId ? { ...order, providerId, providerName } : order,
        ),
      }));
    },
    [],
  );

  const connectEmailAccount = useCallback(
    (rawEmail: string, rawDisplayName?: string): { ok: boolean; error?: string; account?: EmailAccount } => {
      const email = rawEmail.trim().toLowerCase();
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailPattern.test(email)) {
        return { ok: false, error: 'Ingresa un correo electrónico válido (ej. nombre@correo.com).' };
      }
      const fallbackName = email.split('@')[0].slice(0, 32);
      const displayName = (rawDisplayName ?? '').trim().slice(0, 40) || fallbackName;
      const nextAccount: EmailAccount = {
        email,
        displayName,
        connectedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        account: nextAccount,
        recentEmails: [
          nextAccount,
          ...prev.recentEmails.filter((item) => item.email !== email),
        ].slice(0, 5),
      }));
      return { ok: true, account: nextAccount };
    },
    [],
  );

  const signOutAccount = useCallback(() => {
    setState((prev) => ({
      ...prev,
      account: null,
    }));
  }, []);

  const removeRecentEmail = useCallback((email: string) => {
    const normalized = email.trim().toLowerCase();
    setState((prev) => ({
      ...prev,
      recentEmails: prev.recentEmails.filter((item) => item.email !== normalized),
      account: prev.account?.email === normalized ? null : prev.account,
    }));
  }, []);

  const addGenuineCheck = useCallback((record: Omit<GenuineCheckRecord, 'id' | 'createdAt'>) => {
    const created: GenuineCheckRecord = {
      ...record,
      id: `VER-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      genuineChecks: [created, ...prev.genuineChecks].slice(0, 30),
    }));
    return created;
  }, []);

  const removeGenuineCheck = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      genuineChecks: prev.genuineChecks.filter((item) => item.id !== id),
    }));
  }, []);

  const addBotScan = useCallback((record: Omit<BotScanRecord, 'id' | 'createdAt'>) => {
    const created: BotScanRecord = {
      ...record,
      id: `BOT-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      botScans: [created, ...prev.botScans].slice(0, 30),
    }));
    return created;
  }, []);

  const removeBotScan = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      botScans: prev.botScans.filter((item) => item.id !== id),
    }));
  }, []);

  const updateProviderAudit = useCallback(
    (providerId: string, patch: Partial<Omit<ProviderAuditRecord, 'providerId'>>) => {
      setState((prev) => {
        const provider = prev.providers.find((p) => p.id === providerId);
        const current =
          prev.providerAudits[providerId] ??
          (provider
            ? buildDefaultAuditForProvider(provider)
            : {
                providerId,
                status: 'sin-auditar' as const,
                checks: {
                  officialDomainHttps: false,
                  noPasswordRequired: true,
                  verifiableAnalyticsSource: false,
                  compliantNoBots: false,
                },
                notes: '',
                updatedAt: new Date().toISOString(),
              });
        const next: ProviderAuditRecord = {
          ...current,
          ...patch,
          checks: patch.checks ? { ...current.checks, ...patch.checks } : current.checks,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          providerAudits: {
            ...prev.providerAudits,
            [providerId]: next,
          },
        };
      });
    },
    [],
  );

  const resetDemoData = useCallback(() => {
    setState(DEFAULT_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return {
    account: state.account,
    recentEmails: state.recentEmails,
    pointsBalance: state.pointsBalance,
    cart: state.cart,
    orders: state.orders,
    transactions: state.transactions,
    savedLinks: state.savedLinks,
    savedCards: state.savedCards,
    providers: state.providers,
    preferredProviderByNetwork: state.preferredProviderByNetwork,
    genuineChecks: state.genuineChecks,
    botScans: state.botScans,
    providerAudits: state.providerAudits,
    canClaimDailyFree,
    nextClaimAt,
    connectEmailAccount,
    signOutAccount,
    removeRecentEmail,
    addToCart,
    removeFromCart,
    updateCartItemUrl,
    clearCart,
    placeSingleOrder,
    checkoutCart,
    claimDailyFreePoints,
    rechargePoints,
    advanceOrderProgress,
    updateOrderUrl,
    updateOrderProvider,
    cancelOrder,
    addSavedLink,
    updateSavedLink,
    deleteSavedLink,
    saveMaskedCard,
    removeSavedCard,
    addProvider,
    toggleProviderActive,
    deleteProvider,
    setPreferredProvider,
    addGenuineCheck,
    removeGenuineCheck,
    addBotScan,
    removeBotScan,
    updateProviderAudit,
    resetDemoData,
  };
}
