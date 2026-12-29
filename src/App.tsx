/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AssistantsView } from './components/AssistantsView';
import { CartDrawer } from './components/CartDrawer';
import { CatalogView } from './components/CatalogView';
import { DebitCardModal } from './components/DebitCardModal';
import { EmailAuthModal } from './components/EmailAuthModal';
import { Header } from './components/Header';
import { LinksView } from './components/LinksView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OrdersView } from './components/OrdersView';
import { PlansView } from './components/PlansView';
import { ProvidersView } from './components/ProvidersView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QualityView } from './components/QualityView';
import { ServiceDrawer } from './components/ServiceDrawer';
import { WalletView } from './components/WalletView';
import { usePointStore } from './hooks/usePointStore';
import {
  AppView,
  AssistantId,
  CartItem,
  PointPack,
  PriceCode,
  QualityTab,
  ServicePackage,
  SocialNetwork,
} from './types';
import { formatMaskedCardLabel, MaskedDebitCard } from './utils/debitCard';

type PendingDebitPayment =
  | { kind: 'single'; item: Omit<CartItem, 'cartId'> }
  | { kind: 'cart'; amountUsd: number }
  | { kind: 'recharge'; pack: PointPack };

export default function App() {
  const store = usePointStore();
  const [activeView, setActiveView] = useState<AppView>('catalogo');
  const [selectedService, setSelectedService] = useState<ServicePackage | null>(null);
  const [selectedPriceCode, setSelectedPriceCode] = useState<PriceCode>('free');
  const [catalogPreset, setCatalogPreset] = useState<PriceCode>('free');
  const [catalogNetworkPreset, setCatalogNetworkPreset] = useState<'all' | SocialNetwork>('all');
  const [selectedAssistantId, setSelectedAssistantId] = useState<AssistantId>('winston');
  const [qualityTab, setQualityTab] = useState<QualityTab>('verificador');
  const [cartOpen, setCartOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingDebit, setPendingDebit] = useState<PendingDebitPayment | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const navigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectService = (service: ServicePackage, initialTier: PriceCode = 'free') => {
    setSelectedService(service);
    setSelectedPriceCode(initialTier);
  };

  const handleClaimDailyFree = () => {
    const res = store.claimDailyFreePoints();
    setNotice(res.message);
  };

  const handleChooseTierFromPlans = (priceCode: PriceCode) => {
    setCatalogPreset(priceCode);
    setCatalogNetworkPreset('all');
    setActiveView('catalogo');
    window.setTimeout(() => {
      document.getElementById('catalogo-servicios')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleUseLinkInCatalog = (network: SocialNetwork) => {
    setCatalogNetworkPreset(network);
    setActiveView('catalogo');
    window.setTimeout(() => {
      document.getElementById('catalogo-servicios')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleConfirmDebitPayment = (card: MaskedDebitCard, saveReference: boolean) => {
    if (!pendingDebit) return;
    const cardSummary = formatMaskedCardLabel(card.brand, card.last4);
    if (saveReference) {
      store.saveMaskedCard(card);
    }

    if (pendingDebit.kind === 'single') {
      const res = store.placeSingleOrder(pendingDebit.item, 'usd', cardSummary);
      if (res.ok && res.orders?.[0]) {
        setPendingDebit(null);
        setSelectedService(null);
        setNotice(`Pedido ${res.orders[0].id} pagado con ${cardSummary} (simulado).`);
        navigate('pedidos');
      }
      return;
    }

    if (pendingDebit.kind === 'cart') {
      const res = store.checkoutCart('usd', cardSummary);
      if (res.ok) {
        setPendingDebit(null);
        setCartOpen(false);
        setNotice(`Carrito pagado con ${cardSummary} (simulado).`);
        navigate('pedidos');
      }
      return;
    }

    if (pendingDebit.kind === 'recharge') {
      const { pack } = pendingDebit;
      store.rechargePoints(pack, cardSummary);
      setPendingDebit(null);
      setNotice(
        `Recarga de +${pack.points + pack.bonusPoints} pts pagada con ${cardSummary} (simulado).`,
      );
    }
  };

  const debitModalProps = pendingDebit
    ? pendingDebit.kind === 'single'
      ? {
          title: pendingDebit.item.serviceTitle,
          subtitle: pendingDebit.item.quantityLabel,
          amountUsd: pendingDebit.item.usd,
        }
      : pendingDebit.kind === 'cart'
        ? {
            title: 'Pago del carrito',
            subtitle: `${store.cart.length} ${store.cart.length === 1 ? 'servicio' : 'servicios'}`,
            amountUsd: pendingDebit.amountUsd,
          }
        : {
            title: pendingDebit.pack.title,
            subtitle: `+${pendingDebit.pack.points + pendingDebit.pack.bonusPoints} Points`,
            amountUsd: pendingDebit.pack.usd,
          }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#0F172A]">
      <Header
        activeView={activeView}
        onNavigate={navigate}
        cartCount={store.cart.length}
        onOpenCart={() => setCartOpen(true)}
        account={store.account}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {notice && (
        <div className="fixed bottom-5 right-5 z-40 max-w-sm animate-fade-in">
          <div className="flex items-center justify-between gap-3 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-sm">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Cerrar notificación"
              className="text-slate-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'catalogo' && (
          <CatalogView
            key={`catalog-${catalogPreset}-${catalogNetworkPreset}`}
            pointsBalance={store.pointsBalance}
            canClaimDailyFree={store.canClaimDailyFree}
            onClaimDailyFree={handleClaimDailyFree}
            onSelectService={handleSelectService}
            onOpenPlans={() => navigate('planes')}
            onOpenWallet={() => navigate('billetera')}
            onOpenProviders={() => navigate('proveedores')}
            onOpenAssistants={(assistantId = 'winston') => {
              setSelectedAssistantId(assistantId);
              navigate('asistentes');
            }}
            onOpenQuality={(tab = 'verificador') => {
              setQualityTab(tab);
              navigate('calidad');
            }}
            selectedPricePreset={catalogPreset}
            initialNetworkFilter={catalogNetworkPreset}
          />
        )}

        {activeView === 'calidad' && (
          <QualityView
            initialTab={qualityTab}
            providers={store.providers}
            genuineChecks={store.genuineChecks}
            botScans={store.botScans}
            providerAudits={store.providerAudits}
            onAddGenuineCheck={store.addGenuineCheck}
            onRemoveGenuineCheck={(id) => {
              store.removeGenuineCheck(id);
              setNotice('Verificación eliminada del historial.');
            }}
            onAddBotScan={store.addBotScan}
            onRemoveBotScan={(id) => {
              store.removeBotScan(id);
              setNotice('Análisis eliminado del historial.');
            }}
            onUpdateProviderAudit={store.updateProviderAudit}
            onOpenProviders={() => navigate('proveedores')}
            onNotify={setNotice}
          />
        )}

        {activeView === 'asistentes' && (
          <AssistantsView
            initialAssistantId={selectedAssistantId}
            onNavigate={navigate}
          />
        )}

        {activeView === 'planes' && (
          <PlansView
            canClaimDailyFree={store.canClaimDailyFree}
            onClaimDailyFree={handleClaimDailyFree}
            onChooseTier={handleChooseTierFromPlans}
            onOpenWallet={() => navigate('billetera')}
          />
        )}

        {activeView === 'pedidos' && (
          <OrdersView
            orders={store.orders}
            providers={store.providers}
            onAdvanceOrder={store.advanceOrderProgress}
            onUpdateOrderUrl={(orderId, nextUrl) => {
              store.updateOrderUrl(orderId, nextUrl);
              setNotice(`Enlace del pedido ${orderId} actualizado.`);
            }}
            onUpdateOrderProvider={(orderId, providerId, providerName) => {
              store.updateOrderProvider(orderId, providerId, providerName);
              setNotice(`Proveedor de ${orderId} cambiado a ${providerName}.`);
            }}
            onCancelOrder={(id) => {
              store.cancelOrder(id);
              setNotice(`Pedido ${id} cancelado. Reembolso acreditado si aplica.`);
            }}
            onGoToCatalog={() => navigate('catalogo')}
            onOpenProviders={() => navigate('proveedores')}
            onNotify={setNotice}
          />
        )}

        {activeView === 'links' && (
          <LinksView
            savedLinks={store.savedLinks}
            onAddLink={store.addSavedLink}
            onUpdateLink={store.updateSavedLink}
            onDeleteLink={(id) => {
              store.deleteSavedLink(id);
              setNotice('Enlace eliminado de Mis Links.');
            }}
            onUseLinkInCatalog={handleUseLinkInCatalog}
            onNotify={setNotice}
          />
        )}

        {activeView === 'proveedores' && (
          <ProvidersView
            providers={store.providers}
            preferredByNetwork={store.preferredProviderByNetwork}
            onAddProvider={store.addProvider}
            onToggleProvider={(id) => {
              store.toggleProviderActive(id);
              setNotice('Estado del proveedor actualizado.');
            }}
            onDeleteProvider={(id) => {
              store.deleteProvider(id);
              setNotice('Proveedor externo eliminado.');
            }}
            onSetPreferred={store.setPreferredProvider}
            onOpenAudit={() => {
              setQualityTab('auditoria');
              navigate('calidad');
            }}
            onNotify={setNotice}
          />
        )}

        {activeView === 'billetera' && (
          <WalletView
            account={store.account}
            pointsBalance={store.pointsBalance}
            canClaimDailyFree={store.canClaimDailyFree}
            nextClaimAt={store.nextClaimAt}
            transactions={store.transactions}
            savedCards={store.savedCards}
            onOpenAuth={() => setAuthModalOpen(true)}
            onClaimDailyFree={handleClaimDailyFree}
            onRechargePack={(pack) => setPendingDebit({ kind: 'recharge', pack })}
            onRemoveCard={(id) => {
              store.removeSavedCard(id);
              setNotice('Referencia de tarjeta eliminada.');
            }}
            onResetDemo={() => {
              store.resetDemoData();
              setNotice('Datos locales restablecidos al estado inicial.');
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <p className="font-display text-sm font-semibold text-slate-900">El Monte Social</p>
            <p>
              Vistas, suscriptores, likes, comentarios, horas de reproducción y monetización.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <PWAInstallButton variant="footer" />
            <button
              type="button"
              onClick={() => navigate('asistentes')}
              className="text-slate-700 font-medium hover:text-[#DC2626] underline underline-offset-2 cursor-pointer"
            >
              Guías IA
            </button>
            <button
              type="button"
              onClick={() => {
                setQualityTab('verificador');
                navigate('calidad');
              }}
              className="text-slate-700 font-medium hover:text-[#DC2626] underline underline-offset-2 cursor-pointer"
            >
              Calidad y auditoría
            </button>
            <button
              type="button"
              onClick={() => navigate('proveedores')}
              className="text-slate-700 font-medium hover:text-[#DC2626] underline underline-offset-2 cursor-pointer"
            >
              Proveedores externos
            </button>
            <p className="sm:text-right max-w-sm">
              Simulación local sin cobros reales ni claves API en el navegador.
            </p>
          </div>
        </div>
      </footer>

      <ServiceDrawer
        service={selectedService}
        initialPriceCode={selectedPriceCode}
        pointsBalance={store.pointsBalance}
        savedLinks={store.savedLinks}
        providers={store.providers}
        preferredProviderByNetwork={store.preferredProviderByNetwork}
        onManageProviders={() => navigate('proveedores')}
        onClose={() => setSelectedService(null)}
        onAddToCart={(item) => {
          store.addToCart(item);
          setNotice(`${item.serviceTitle} agregado al carrito.`);
        }}
        onOrderNow={(item, method) => {
          const res = store.placeSingleOrder(item, method);
          if (res.ok && res.orders?.[0]) {
            setNotice(`Pedido ${res.orders[0].id} registrado en Mis Pedidos.`);
            navigate('pedidos');
          }
          return res;
        }}
        onRequestDebitOrder={(item) => setPendingDebit({ kind: 'single', item })}
      />

      <CartDrawer
        isOpen={cartOpen}
        items={store.cart}
        pointsBalance={store.pointsBalance}
        onClose={() => setCartOpen(false)}
        onRemoveItem={store.removeFromCart}
        onUpdateItemUrl={(cartId, nextUrl) => {
          store.updateCartItemUrl(cartId, nextUrl);
          setNotice('Enlace del carrito actualizado.');
        }}
        onClearCart={store.clearCart}
        onCheckout={store.checkoutCart}
        onRequestDebitCheckout={(amountUsd) => setPendingDebit({ kind: 'cart', amountUsd })}
        onGoToOrders={() => navigate('pedidos')}
      />

      <DebitCardModal
        isOpen={pendingDebit !== null}
        title={debitModalProps?.title ?? ''}
        subtitle={debitModalProps?.subtitle ?? ''}
        amountUsd={debitModalProps?.amountUsd ?? 0}
        savedCards={store.savedCards}
        onClose={() => setPendingDebit(null)}
        onConfirm={handleConfirmDebitPayment}
      />

      <EmailAuthModal
        isOpen={authModalOpen}
        account={store.account}
        recentEmails={store.recentEmails}
        onClose={() => setAuthModalOpen(false)}
        onConnect={(email, displayName) => {
          const res = store.connectEmailAccount(email, displayName);
          if (res.ok && res.account) {
            setNotice(`Conectado como ${res.account.email}.`);
          }
          return res;
        }}
        onSignOut={() => {
          store.signOutAccount();
          setNotice('Sesión cerrada en este dispositivo.');
        }}
        onRemoveRecent={(email) => {
          store.removeRecentEmail(email);
          setNotice('Correo eliminado de los recientes.');
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
