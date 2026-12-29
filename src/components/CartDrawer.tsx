import { Check, CheckCircle2, Pencil, Trash2, Wand2, X } from 'lucide-react';
import { useState } from 'react';
import { formatPoints, formatUsd, NETWORK_META } from '../data/catalog';
import { CartItem, OrderItem } from '../types';
import { diagnoseAndFixSocialLink } from '../utils/socialLinks';
import { NetworkIcon } from './NetworkIcon';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  pointsBalance: number;
  onClose: () => void;
  onRemoveItem: (cartId: string) => void;
  onUpdateItemUrl: (cartId: string, nextUrl: string) => void;
  onClearCart: () => void;
  onCheckout: (paymentMode: 'points' | 'usd') => {
    ok: boolean;
    error?: string;
    orders?: OrderItem[];
  };
  onRequestDebitCheckout: (amountUsd: number) => void;
  onGoToOrders: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  pointsBalance,
  onClose,
  onRemoveItem,
  onUpdateItemUrl,
  onClearCart,
  onCheckout,
  onRequestDebitCheckout,
  onGoToOrders,
}: CartDrawerProps) {
  const [paymentMode, setPaymentMode] = useState<'usd' | 'points'>('usd');
  const [error, setError] = useState('');
  const [confirmedOrders, setConfirmedOrders] = useState<OrderItem[] | null>(null);
  const [editingCartId, setEditingCartId] = useState<string | null>(null);
  const [draftUrl, setDraftUrl] = useState('');

  if (!isOpen) return null;

  const totalUsd = items.reduce((sum, item) => sum + item.usd, 0);
  const totalPoints = items.reduce(
    (sum, item) => sum + (item.priceCode === 'free' ? 0 : item.pointsCost),
    0,
  );
  const onlyFree = items.length > 0 && items.every((item) => item.priceCode === 'free');
  const insufficientPoints = !onlyFree && paymentMode === 'points' && pointsBalance < totalPoints;

  const handleClose = () => {
    setConfirmedOrders(null);
    setEditingCartId(null);
    setError('');
    onClose();
  };

  const handleConfirm = () => {
    if (!onlyFree && paymentMode === 'usd') {
      onRequestDebitCheckout(totalUsd);
      return;
    }
    const result = onCheckout(onlyFree ? 'usd' : paymentMode);
    if (!result.ok) {
      setError(result.error ?? 'No se pudo completar la orden.');
      return;
    }
    setError('');
    setConfirmedOrders(result.orders ?? []);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <button
        type="button"
        aria-label="Cerrar carrito"
        className="flex-1 cursor-default"
        onClick={handleClose}
      />

      <aside className="animate-slide-in w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="cart-drawer-title" className="font-display text-xl font-semibold text-slate-900">
            Carrito ({items.length})
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrders ? (
          <div className="p-6 flex-1 flex flex-col justify-center items-center text-center space-y-5">
            <CheckCircle2 className="w-12 h-12 text-[#15803D]" aria-hidden="true" />
            <div className="space-y-1.5">
              <h3 className="font-display text-2xl font-semibold text-slate-900">
                Pedido registrado
              </h3>
              <p className="text-sm text-slate-600">
                {confirmedOrders.length === 1
                  ? `Tu orden ${confirmedOrders[0].id} está en cola para seguimiento.`
                  : `Se registraron ${confirmedOrders.length} órdenes en tu panel.`}
              </p>
            </div>
            <div className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-2">
              {confirmedOrders.map((ord) => (
                <div key={ord.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-slate-900">{ord.id}</span>
                  <span className="text-slate-600 truncate">{ord.serviceTitle}</span>
                  <span className="font-mono text-slate-900 tabular-nums shrink-0">
                    {ord.quantityLabel}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex w-full gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer min-h-[44px]"
              >
                Seguir explorando
              </button>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onGoToOrders();
                }}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] cursor-pointer min-h-[44px]"
              >
                Ver mis pedidos
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 flex-1 flex flex-col justify-center items-center text-center space-y-3">
            <p className="font-display text-lg font-semibold text-slate-900">
              Tu carrito está vacío
            </p>
            <p className="text-sm text-slate-600 max-w-xs">
              Agrega paquetes gratuitos o planes entre $1.99 y $16.99 desde el catálogo.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] cursor-pointer min-h-[42px]"
            >
              Explorar catálogo
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-6">
              {items.map((item) => {
                const isEditing = editingCartId === item.cartId;
                const diag = isEditing ? diagnoseAndFixSocialLink(draftUrl, item.network) : null;

                return (
                  <div key={item.cartId} className="py-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <NetworkIcon network={item.network} className="w-3.5 h-3.5" />
                          <span>{NETWORK_META[item.network].label}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.quantityLabel}</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900">{item.serviceTitle}</p>
                        {!isEditing && (
                          <p className="font-mono text-xs text-slate-500 truncate">
                            {item.targetUrl}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            item.priceCode === 'free' ? 'text-[#15803D]' : 'text-slate-900'
                          }`}
                        >
                          {item.priceCode === 'free'
                            ? 'Gratis'
                            : paymentMode === 'points'
                              ? `${item.pointsCost} pts`
                              : formatUsd(item.usd)}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                setEditingCartId(null);
                              } else {
                                setEditingCartId(item.cartId);
                                setDraftUrl(item.targetUrl);
                              }
                            }}
                            aria-label={`Editar enlace de ${item.serviceTitle}`}
                            className="text-slate-400 hover:text-slate-900 transition-colors cursor-pointer p-1"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.cartId)}
                            aria-label={`Eliminar ${item.serviceTitle}`}
                            className="text-slate-400 hover:text-[#DC2626] transition-colors cursor-pointer p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {isEditing && diag && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                        <input
                          type="text"
                          value={draftUrl}
                          onChange={(e) => setDraftUrl(e.target.value)}
                          aria-label="Corregir enlace del carrito"
                          className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md focus:border-[#DC2626] focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span
                              className={
                                !diag.isValid || diag.networkMismatch
                                  ? 'text-[#DC2626]'
                                  : diag.canAutoFix
                                    ? 'text-[#B45309]'
                                    : 'text-[#15803D]'
                              }
                            >
                              {!diag.isValid
                                ? 'Formato inválido'
                                : diag.networkMismatch
                                  ? 'Otra red'
                                  : diag.canAutoFix
                                    ? 'Mejorable'
                                    : 'Válido'}
                            </span>
                            {diag.canAutoFix && (
                              <button
                                type="button"
                                onClick={() => setDraftUrl(diag.fixedUrl)}
                                className="inline-flex items-center gap-1 font-medium text-slate-900 underline cursor-pointer"
                              >
                                <Wand2 className="w-3 h-3" />
                                <span>Arreglar</span>
                              </button>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingCartId(null)}
                              className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={!diag.isValid || diag.networkMismatch}
                              onClick={() => {
                                onUpdateItemUrl(item.cartId, diag.fixedUrl);
                                setEditingCartId(null);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-slate-900 rounded-md disabled:bg-slate-300 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>Guardar</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="border-t border-slate-200 p-6 space-y-4 bg-slate-50/60">
              {!onlyFree && (
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/70 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMode('usd');
                      setError('');
                    }}
                    className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[40px] ${
                      paymentMode === 'usd'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Tarjeta de débito
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMode('points');
                      setError('');
                    }}
                    className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[40px] ${
                      paymentMode === 'points'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Usar Points
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Total a confirmar</span>
                <span className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {onlyFree
                    ? 'Gratis ($0.00)'
                    : paymentMode === 'points'
                      ? formatPoints(totalPoints)
                      : formatUsd(totalUsd)}
                </span>
              </div>

              {paymentMode === 'points' && !onlyFree && (
                <p
                  className={`text-xs tabular-nums ${
                    insufficientPoints ? 'text-[#DC2626]' : 'text-slate-600'
                  }`}
                >
                  Saldo disponible: {formatPoints(pointsBalance)}
                </p>
              )}

              {error && (
                <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClearCart}
                  className="px-3.5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer min-h-[44px]"
                >
                  Vaciar
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={insufficientPoints}
                  className={`flex-1 px-4 py-3 text-sm font-medium text-white rounded-lg transition-colors min-h-[44px] ${
                    insufficientPoints
                      ? 'bg-slate-300 cursor-not-allowed'
                      : onlyFree
                        ? 'bg-[#15803D] hover:bg-[#166534] cursor-pointer'
                        : 'bg-[#DC2626] hover:bg-[#B91C1C] cursor-pointer'
                  }`}
                >
                  {onlyFree
                    ? 'Confirmar gratis'
                    : paymentMode === 'usd'
                      ? `Pagar ${formatUsd(totalUsd)} con débito`
                      : 'Confirmar con Points'}
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Pago con tarjeta de débito simulado localmente sin cobros reales.
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
