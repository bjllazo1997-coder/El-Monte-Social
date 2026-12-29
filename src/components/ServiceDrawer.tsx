import { Check, Copy, ExternalLink, ShoppingBag, Wand2, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CATEGORY_META,
  formatPoints,
  formatUsd,
  GOOGLE_STUDIO_URL,
  NETWORK_META,
  PRICE_TIER_MAP,
  VIEW_DELIVERY_WINDOWS,
  ViewDeliveryWindowId,
  YOUTUBE_STUDIO_URL,
} from '../data/catalog';
import {
  CartItem,
  ExternalProvider,
  PaymentMethod,
  PriceCode,
  SavedSocialLink,
  ServicePackage,
  SocialNetwork,
} from '../types';
import { diagnoseAndFixSocialLink } from '../utils/socialLinks';
import { NetworkIcon } from './NetworkIcon';

interface ServiceDrawerProps {
  service: ServicePackage | null;
  initialPriceCode?: PriceCode;
  pointsBalance: number;
  savedLinks: SavedSocialLink[];
  providers: ExternalProvider[];
  preferredProviderByNetwork: Partial<Record<SocialNetwork, string>>;
  onManageProviders: () => void;
  onClose: () => void;
  onAddToCart: (item: Omit<CartItem, 'cartId'>) => void;
  onOrderNow: (
    item: Omit<CartItem, 'cartId'>,
    paymentMethod: PaymentMethod,
  ) => { ok: boolean; error?: string };
  onRequestDebitOrder: (item: Omit<CartItem, 'cartId'>) => void;
}

export function ServiceDrawer({
  service,
  initialPriceCode = 'free',
  pointsBalance,
  savedLinks,
  providers,
  preferredProviderByNetwork,
  onManageProviders,
  onClose,
  onAddToCart,
  onOrderNow,
  onRequestDebitOrder,
}: ServiceDrawerProps) {
  const [selectedCode, setSelectedCode] = useState<PriceCode>(initialPriceCode);
  const [targetUrl, setTargetUrl] = useState('');
  const [providerId, setProviderId] = useState('');
  const [audienceMode, setAudienceMode] = useState<'organica' | 'gradual'>('organica');
  const [deliveryWindowId, setDeliveryWindowId] = useState<ViewDeliveryWindowId>('24h');
  const [targetRegion, setTargetRegion] = useState('Latinoamérica (Español)');
  const [niche, setNiche] = useState('General');
  const [customComments, setCustomComments] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialPriceCode === 'free' ? 'gratis' : 'points',
  );
  const [error, setError] = useState('');
  const [briefCopied, setBriefCopied] = useState(false);

  const compatibleProviders = useMemo(() => {
    if (!service) return [];
    const byNetwork = providers.filter(
      (p) => p.isActive && p.networks.includes(service.network),
    );
    const byBoth = byNetwork.filter((p) => p.categories.includes(service.category));
    return byBoth.length > 0 ? byBoth : byNetwork;
  }, [providers, service]);

  useEffect(() => {
    if (service) {
      setSelectedCode(initialPriceCode);
      setPaymentMethod(initialPriceCode === 'free' ? 'gratis' : 'usd');
      setTargetUrl('');
      const preferredId = preferredProviderByNetwork[service.network];
      const match = providers.find(
        (p) => p.id === preferredId && p.isActive && p.networks.includes(service.network),
      );
      const fallback = providers.find(
        (p) => p.isActive && p.networks.includes(service.network),
      );
      setProviderId(match?.id ?? fallback?.id ?? '');
      setAudienceMode('organica');
      setDeliveryWindowId('24h');
      setTargetRegion('Latinoamérica (Español)');
      setNiche('General');
      setCustomComments('');
      setError('');
      setBriefCopied(false);
    }
  }, [service, initialPriceCode, preferredProviderByNetwork, providers]);

  const linkDiagnosis = useMemo(
    () => (service ? diagnoseAndFixSocialLink(targetUrl, service.network) : null),
    [targetUrl, service],
  );

  const matchingSavedLinks = useMemo(
    () => (service ? savedLinks.filter((l) => l.network === service.network) : []),
    [savedLinks, service],
  );

  if (!service) return null;

  const activeTier =
    service.tiers.find((t) => t.priceCode === selectedCode) ?? service.tiers[0];
  const tierMeta = PRICE_TIER_MAP[selectedCode];
  const isFree = selectedCode === 'free';
  const isViewService =
    service.category === 'vistas' || service.category === 'vista-like';
  const selectedDeliveryWindow =
    VIEW_DELIVERY_WINDOWS.find((w) => w.id === deliveryWindowId) ?? VIEW_DELIVERY_WINDOWS[0];
  const effectiveEstimatedTime = isViewService
    ? `${selectedDeliveryWindow.label} (rango 1–24 h)`
    : activeTier.estimatedTime;
  const effectiveMethod: PaymentMethod = isFree ? 'gratis' : paymentMethod;
  const insufficientPoints =
    effectiveMethod === 'points' && pointsBalance < activeTier.pointsCost;

  const buildPayload = (): Omit<CartItem, 'cartId'> | null => {
    const cleaned = targetUrl.trim();
    if (!cleaned || cleaned.length < 2) {
      setError('Ingresa el enlace o @usuario público donde entregar el pedido.');
      return null;
    }
    if (!linkDiagnosis?.isValid) {
      setError(linkDiagnosis?.issues[0] ?? 'Revisa el formato del enlace antes de continuar.');
      return null;
    }
    if (linkDiagnosis.networkMismatch && linkDiagnosis.detectedNetwork) {
      setError(
        `Este enlace es de ${NETWORK_META[linkDiagnosis.detectedNetwork].label}, pero el servicio es para ${NETWORK_META[service.network].label}.`,
      );
      return null;
    }
    const selectedProvider = compatibleProviders.find((p) => p.id === providerId);
    setError('');
    return {
      serviceId: service.id,
      serviceTitle: service.title,
      network: service.network,
      category: service.category,
      priceCode: selectedCode,
      usd: tierMeta.usd,
      pointsCost: activeTier.pointsCost,
      quantityLabel: activeTier.quantityLabel,
      estimatedTime: effectiveEstimatedTime,
      targetUrl: linkDiagnosis.fixedUrl,
      providerId: selectedProvider?.id,
      providerName: selectedProvider?.name,
      audienceLabel:
        audienceMode === 'organica'
          ? 'Audiencia real · Sin bots'
          : 'Promoción gradual orgánica · Sin bots',
      targetRegion,
      niche,
      customComments: service.requiresComments ? customComments.trim() || undefined : undefined,
    };
  };

  const handleSubmitOrder = (e: FormEvent) => {
    e.preventDefault();
    const payload = buildPayload();
    if (!payload) return;
    if (effectiveMethod === 'usd') {
      onRequestDebitOrder(payload);
      return;
    }
    const result = onOrderNow(payload, effectiveMethod);
    if (!result.ok) {
      setError(result.error ?? 'No se pudo procesar el pedido.');
      return;
    }
    onClose();
  };

  const handleAddCart = () => {
    const payload = buildPayload();
    if (!payload) return;
    onAddToCart(payload);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-drawer-title"
    >
      <button
        type="button"
        aria-label="Cerrar panel"
        className="flex-1 cursor-default"
        onClick={onClose}
      />

      <aside className="animate-slide-in w-full max-w-lg bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <NetworkIcon network={service.network} className="w-4 h-4 text-slate-900" />
            <span>
              {NETWORK_META[service.network].label} · {CATEGORY_META[service.category].label}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configurador"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmitOrder} className="p-6 space-y-6 flex-1 flex flex-col">
          <div>
            <h2
              id="service-drawer-title"
              className="font-display text-2xl font-semibold text-slate-900"
            >
              {service.title}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{service.subtitle}</p>
            <p className="text-xs text-slate-500 mt-2 tabular-nums">
              {service.retention} · {service.startWindow} · Entrega {effectiveEstimatedTime}
            </p>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-slate-900">
              Selecciona el paquete
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {service.tiers.map((tier) => {
                const isSelected = tier.priceCode === selectedCode;
                const freeTier = tier.priceCode === 'free';
                return (
                  <button
                    key={tier.priceCode}
                    type="button"
                    onClick={() => {
                      setSelectedCode(tier.priceCode);
                      setPaymentMethod(freeTier ? 'gratis' : 'usd');
                      setError('');
                    }}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? freeTier
                          ? 'border-[#15803D] bg-[#15803D]/5'
                          : 'border-[#DC2626] bg-[#DC2626]/5'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        freeTier ? 'text-[#15803D]' : 'text-slate-900'
                      }`}
                    >
                      {freeTier ? 'Gratis' : `$${PRICE_TIER_MAP[tier.priceCode].usd.toFixed(2)}`}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 tabular-nums leading-snug">
                      {tier.quantityLabel}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <label htmlFor="target-url" className="block text-sm font-medium text-slate-900">
              Enlace del video, publicación o canal
            </label>
            <input
              id="target-url"
              type="text"
              value={targetUrl}
              onChange={(e) => {
                setTargetUrl(e.target.value);
                if (error) setError('');
              }}
              placeholder={service.urlPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[44px]"
            />

            {targetUrl.trim() && linkDiagnosis && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-medium ${
                      !linkDiagnosis.isValid || linkDiagnosis.networkMismatch
                        ? 'text-[#DC2626]'
                        : linkDiagnosis.canAutoFix
                          ? 'text-[#B45309]'
                          : 'text-[#15803D]'
                    }`}
                  >
                    {!linkDiagnosis.isValid
                      ? linkDiagnosis.issues[0] ?? 'Formato de enlace no válido'
                      : linkDiagnosis.networkMismatch && linkDiagnosis.detectedNetwork
                        ? `El enlace pertenece a ${NETWORK_META[linkDiagnosis.detectedNetwork].label}`
                        : linkDiagnosis.canAutoFix
                          ? 'Corrección automática disponible'
                          : 'Enlace válido'}
                  </span>
                  {linkDiagnosis.canAutoFix && (
                    <button
                      type="button"
                      onClick={() => {
                        setTargetUrl(linkDiagnosis.fixedUrl);
                        setError('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-[#DC2626] cursor-pointer whitespace-nowrap"
                    >
                      <Wand2 className="w-3 h-3" aria-hidden="true" />
                      <span>Arreglar enlace</span>
                    </button>
                  )}
                </div>
                {linkDiagnosis.canAutoFix && (
                  <p className="font-mono text-[11px] text-slate-600 truncate">
                    → {linkDiagnosis.fixedUrl}
                  </p>
                )}
              </div>
            )}

            {matchingSavedLinks.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-medium text-slate-500">
                  Usar uno de tus links guardados:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {matchingSavedLinks.map((saved) => (
                    <button
                      key={saved.id}
                      type="button"
                      onClick={() => {
                        setTargetUrl(saved.url);
                        setError('');
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors cursor-pointer max-w-full truncate"
                    >
                      {saved.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="text-xs text-slate-500">{service.urlHint}</p>
          </div>

          {service.requiresComments && (
            <div className="space-y-2">
              <label htmlFor="custom-comments" className="block text-sm font-medium text-slate-900">
                Comentarios personalizados (opcional)
              </label>
              <textarea
                id="custom-comments"
                rows={3}
                value={customComments}
                onChange={(e) => setCustomComments(e.target.value)}
                placeholder={'Escribe un comentario por línea\nEj: Excelente explicación'}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-3 pt-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-slate-900">
                Audiencia genuina (sin bots)
              </span>
              <span className="text-[11px] font-medium text-[#15803D]">Promoción orgánica</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setAudienceMode('organica')}
                className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                  audienceMode === 'organica'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Por interés real
              </button>
              <button
                type="button"
                onClick={() => setAudienceMode('gradual')}
                className={`py-2 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                  audienceMode === 'gradual'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ritmo gradual
              </button>
            </div>

            {isViewService && (
              <div className="space-y-2 pt-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="block text-[11px] font-medium text-slate-700">
                    Ventana de entrega de vistas (24 h a 1 h)
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {selectedDeliveryWindow.detail}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {VIEW_DELIVERY_WINDOWS.map((win) => {
                    const active = deliveryWindowId === win.id;
                    return (
                      <button
                        key={win.id}
                        type="button"
                        onClick={() => setDeliveryWindowId(win.id)}
                        className={`py-2 px-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer tabular-nums min-h-[38px] ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {win.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Todo el paquete de vistas se planifica entre 24 horas y 1 hora. En campañas reales
                  el ritmo final depende de la aprobación y la audiencia humana disponible.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="target-region" className="block text-[11px] text-slate-600">
                  Región / idioma
                </label>
                <select
                  id="target-region"
                  value={targetRegion}
                  onChange={(e) => setTargetRegion(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-[#DC2626] focus:outline-none min-h-[38px]"
                >
                  <option>Latinoamérica (Español)</option>
                  <option>España (Español)</option>
                  <option>Estados Unidos (Hispano)</option>
                  <option>Global (Multidioma)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="target-niche" className="block text-[11px] text-slate-600">
                  Temática / interés
                </label>
                <select
                  id="target-niche"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-[#DC2626] focus:outline-none min-h-[38px]"
                >
                  <option>General</option>
                  <option>Entretenimiento</option>
                  <option>Música</option>
                  <option>Gaming</option>
                  <option>Educación</option>
                  <option>Tecnología</option>
                  <option>Negocios</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="order-provider" className="text-sm font-medium text-slate-900">
                Proveedor externo
              </label>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onManageProviders();
                }}
                className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
              >
                Gestionar proveedores
              </button>
            </div>
            {compatibleProviders.length > 0 ? (
              <select
                id="order-provider"
                value={providerId}
                onChange={(e) => setProviderId(e.target.value)}
                className="w-full px-3 py-2.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:border-[#DC2626] focus:outline-none min-h-[40px]"
              >
                {compatibleProviders.map((prov) => (
                  <option key={prov.id} value={prov.id}>
                    {prov.name} ({prov.type === 'oficial' ? 'Oficial' : 'Externo'})
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-[#B45309] bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                No hay proveedores activos para {NETWORK_META[service.network].label}. Activa uno en
                Proveedores externos.
              </p>
            )}

            {(service.network === 'youtube' ||
              providerId === 'prov-youtube-studio' ||
              providerId === 'prov-youtube-ads') && (
              <div className="mt-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-slate-900">
                    Lanzar campaña con YouTube Studio y Google Studio
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Copia el brief con tu enlace, presupuesto y audiencia para crear la promoción
                    oficial sin bots en tu panel de Google.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={YOUTUBE_STUDIO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors min-h-[34px]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>YouTube Studio</span>
                  </a>
                  <a
                    href={GOOGLE_STUDIO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors min-h-[34px]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Google Studio</span>
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      const prov = compatibleProviders.find((p) => p.id === providerId);
                      const brief = [
                        `Servicio: ${service.title}`,
                        `Plataforma: ${prov?.name ?? 'YouTube Studio / Google Studio'}`,
                        `Enlace: ${linkDiagnosis?.isValid ? linkDiagnosis.fixedUrl : targetUrl.trim() || '(sin definir)'}`,
                        `Paquete: ${isFree ? 'Plan Gratuito ($0.00)' : formatUsd(tierMeta.usd)} · ${activeTier.quantityLabel}`,
                        `Entrega estimada: ${effectiveEstimatedTime}`,
                        `Audiencia: ${audienceMode === 'organica' ? 'Por interés real (sin bots)' : 'Ritmo gradual orgánico (sin bots)'}`,
                        `Región: ${targetRegion}`,
                        `Temática: ${niche}`,
                        service.requiresComments && customComments.trim()
                          ? `Comentarios:\n${customComments.trim()}`
                          : '',
                      ]
                        .filter(Boolean)
                        .join('\n');
                      try {
                        await navigator.clipboard.writeText(brief);
                        setBriefCopied(true);
                        window.setTimeout(() => setBriefCopied(false), 2000);
                      } catch {
                        // ignore clipboard errors gracefully
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer min-h-[34px]"
                  >
                    {briefCopied ? (
                      <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{briefCopied ? 'Brief copiado' : 'Copiar brief'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {!isFree && (
            <div className="space-y-2">
              <span className="block text-sm font-medium text-slate-900">Método de pago</span>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('usd')}
                  className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[40px] ${
                    paymentMethod === 'usd'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tarjeta de débito
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('points')}
                  className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[40px] ${
                    paymentMethod === 'points'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Points ({activeTier.pointsCost})
                </button>
              </div>
              {paymentMethod === 'points' && (
                <p
                  className={`text-xs tabular-nums ${
                    insufficientPoints ? 'text-[#DC2626]' : 'text-slate-600'
                  }`}
                >
                  Tu saldo actual: {formatPoints(pointsBalance)}
                  {insufficientPoints ? ' — insuficiente para este paquete.' : ''}
                </p>
              )}
            </div>
          )}

          {error && (
            <p className="text-sm text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="mt-auto pt-5 border-t border-slate-200 space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">Total estimado</p>
                <p className="text-sm font-medium text-slate-900 tabular-nums">
                  {activeTier.quantityLabel}
                </p>
              </div>
              <p
                className={`font-mono text-2xl font-semibold tabular-nums ${
                  isFree ? 'text-[#15803D]' : 'text-slate-900'
                }`}
              >
                {effectiveMethod === 'gratis'
                  ? '$0.00'
                  : effectiveMethod === 'points'
                    ? formatPoints(activeTier.pointsCost)
                    : formatUsd(tierMeta.usd)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleAddCart}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer min-h-[44px]"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>Agregar al carrito</span>
              </button>
              <button
                type="submit"
                disabled={insufficientPoints}
                className={`px-4 py-3 text-sm font-medium text-white rounded-lg transition-colors min-h-[44px] ${
                  insufficientPoints
                    ? 'bg-slate-300 cursor-not-allowed'
                    : isFree
                      ? 'bg-[#15803D] hover:bg-[#166534] cursor-pointer'
                      : 'bg-[#DC2626] hover:bg-[#B91C1C] cursor-pointer'
                }`}
              >
                {isFree
                  ? 'Activar gratis ahora'
                  : effectiveMethod === 'usd'
                    ? `Pagar ${formatUsd(tierMeta.usd)} con débito`
                    : 'Confirmar con Points'}
              </button>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Los pagos con tarjeta de débito se simulan localmente sin cobros reales ni guardado de
              datos sensibles.
            </p>
          </div>
        </form>
      </aside>
    </div>
  );
}
