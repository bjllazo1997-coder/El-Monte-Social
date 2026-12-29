import {
  Check,
  Copy,
  ExternalLink,
  Pencil,
  Play,
  RotateCcw,
  Search,
  Wand2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  formatDateShort,
  formatPoints,
  formatUsd,
  GOOGLE_STUDIO_URL,
  NETWORK_META,
  YOUTUBE_STUDIO_URL,
} from '../data/catalog';
import { ExternalProvider, OrderItem, OrderStatus } from '../types';
import { diagnoseAndFixSocialLink, isSafeHttpUrl } from '../utils/socialLinks';
import { NetworkIcon } from './NetworkIcon';

interface OrdersViewProps {
  orders: OrderItem[];
  providers: ExternalProvider[];
  onAdvanceOrder: (orderId: string) => void;
  onUpdateOrderUrl: (orderId: string, nextUrl: string) => void;
  onUpdateOrderProvider: (orderId: string, providerId: string, providerName: string) => void;
  onCancelOrder: (orderId: string) => void;
  onGoToCatalog: () => void;
  onOpenProviders: () => void;
  onNotify: (msg: string) => void;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  'en-cola': 'En cola',
  'en-proceso': 'En proceso',
  completado: 'Completado',
  cancelado: 'Cancelado',
};

const STATUS_TEXT_COLOR: Record<OrderStatus, string> = {
  'en-cola': 'text-slate-600',
  'en-proceso': 'text-[#B45309]',
  completado: 'text-[#15803D]',
  cancelado: 'text-[#DC2626]',
};

const STATUS_TABS: { id: 'all' | OrderStatus; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'en-cola', label: 'En cola' },
  { id: 'en-proceso', label: 'En proceso' },
  { id: 'completado', label: 'Completados' },
  { id: 'cancelado', label: 'Cancelados' },
];

export function OrdersView({
  orders,
  providers,
  onAdvanceOrder,
  onUpdateOrderUrl,
  onUpdateOrderProvider,
  onCancelOrder,
  onGoToCatalog,
  onOpenProviders,
  onNotify,
}: OrdersViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [query, setQuery] = useState('');
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [draftUrl, setDraftUrl] = useState('');

  const handleCopyBrief = async (order: OrderItem) => {
    const brief = [
      `Pedido: ${order.id}`,
      `Servicio: ${order.serviceTitle}`,
      `Red: ${NETWORK_META[order.network].label}`,
      `Enlace: ${order.targetUrl}`,
      `Cantidad: ${order.quantityLabel}`,
      `Proveedor: ${order.providerName ?? 'Sin asignar'}`,
      `Audiencia: ${[order.audienceLabel, order.targetRegion, order.niche].filter(Boolean).join(' · ') || 'Orgánica'}`,
      order.customComments ? `Comentarios:\n${order.customComments}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(brief);
      onNotify(`Brief de ${order.id} copiado para enviar al proveedor.`);
    } catch {
      onNotify('No se pudo copiar el brief automáticamente.');
    }
  };

  const counts = useMemo(() => {
    return {
      total: orders.length,
      active: orders.filter((o) => o.status === 'en-cola' || o.status === 'en-proceso').length,
      done: orders.filter((o) => o.status === 'completado').length,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        order.serviceTitle.toLowerCase().includes(q) ||
        order.targetUrl.toLowerCase().includes(q) ||
        (order.providerName ?? '').toLowerCase().includes(q) ||
        NETWORK_META[order.network].label.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            Mis Pedidos
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Seguimiento de pedidos, edición de enlaces y asignación de proveedores externos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenProviders}
            className="px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            Proveedores externos
          </button>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            Nuevo pedido
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total registrados</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">En cola o proceso</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#B45309] tabular-nums">
            {counts.active}
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Completados</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#15803D] tabular-nums">
            {counts.done}
          </p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ID, red o enlace..."
            aria-label="Buscar pedido"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[40px]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-slate-900">
            No se encontraron pedidos
          </p>
          <p className="text-sm text-slate-600">
            Crea un pedido gratuito o de $1.99 a $16.99 desde el catálogo para verlo aquí.
          </p>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="mt-2 px-5 py-2.5 text-sm font-medium text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] cursor-pointer min-h-[42px]"
          >
            Ir al catálogo
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600">Pedido</th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600">Servicio y link</th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600">Cantidad</th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 text-right">
                    Pago
                  </th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600">Progreso</th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600">Estado</th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((order) => {
                  const canManage = order.status === 'en-cola' || order.status === 'en-proceso';
                  const isEditing = editingOrderId === order.id;
                  const diag = isEditing
                    ? diagnoseAndFixSocialLink(draftUrl, order.network)
                    : null;

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-4 align-top">
                        <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {order.id}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {formatDateShort(order.createdAt)}
                        </p>
                      </td>
                      <td className="py-4 px-4 align-top max-w-[300px]">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <NetworkIcon network={order.network} className="w-3.5 h-3.5" />
                          <span>{NETWORK_META[order.network].label}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-900 mt-0.5">
                          {order.serviceTitle}
                        </p>
                        {(order.audienceLabel || order.targetRegion || order.niche) && (
                          <p className="text-[11px] text-[#15803D] mt-0.5">
                            {[order.audienceLabel, order.targetRegion, order.niche]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}

                        {isEditing && diag ? (
                          <div className="mt-2 space-y-1.5">
                            <input
                              type="text"
                              value={draftUrl}
                              onChange={(e) => setDraftUrl(e.target.value)}
                              aria-label={`Editar enlace de ${order.id}`}
                              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md focus:border-[#DC2626] focus:outline-none"
                            />
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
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
                                  ? 'Inválido'
                                  : diag.networkMismatch
                                    ? 'Otra red'
                                    : diag.canAutoFix
                                      ? 'Mejorable'
                                      : 'OK'}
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
                              <button
                                type="button"
                                disabled={!diag.isValid || diag.networkMismatch}
                                onClick={() => {
                                  onUpdateOrderUrl(order.id, diag.fixedUrl);
                                  setEditingOrderId(null);
                                }}
                                className="inline-flex items-center gap-1 font-medium text-[#15803D] disabled:text-slate-400 cursor-pointer ml-auto"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Guardar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingOrderId(null)}
                                className="text-slate-500 hover:text-slate-800 cursor-pointer"
                                aria-label="Cancelar edición"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 mt-0.5">
                            <p className="font-mono text-xs text-slate-500 truncate">
                              {order.targetUrl}
                            </p>
                            {canManage && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingOrderId(order.id);
                                  setDraftUrl(order.targetUrl);
                                }}
                                className="text-slate-400 hover:text-[#DC2626] shrink-0 cursor-pointer"
                                title="Editar o arreglar enlace"
                                aria-label={`Editar enlace de ${order.id}`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}

                        {(() => {
                          const byNetwork = providers.filter(
                            (p) => p.isActive && p.networks.includes(order.network),
                          );
                          const byBoth = byNetwork.filter((p) =>
                            p.categories.includes(order.category),
                          );
                          const compatible = byBoth.length > 0 ? byBoth : byNetwork;
                          const currentProv = providers.find((p) => p.id === order.providerId);
                          const safePortal =
                            currentProv && isSafeHttpUrl(currentProv.websiteUrl)
                              ? currentProv.websiteUrl
                              : null;
                          return (
                            <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                              {canManage && compatible.length > 0 ? (
                                <select
                                  value={order.providerId ?? ''}
                                  onChange={(e) => {
                                    const next = compatible.find((p) => p.id === e.target.value);
                                    if (next) {
                                      onUpdateOrderProvider(order.id, next.id, next.name);
                                    }
                                  }}
                                  aria-label={`Proveedor de ${order.id}`}
                                  className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded px-2 py-1 max-w-[190px]"
                                >
                                  {compatible.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.name}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="text-[11px] text-slate-500">
                                  {order.providerName ?? 'Sin proveedor asignado'}
                                </span>
                              )}

                              {order.network === 'youtube' ? (
                                <>
                                  <a
                                    href={YOUTUBE_STUDIO_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#DC2626] hover:underline"
                                    title="Abrir YouTube Studio (Promociones)"
                                  >
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                    <span>YT Studio</span>
                                  </a>
                                  <a
                                    href={GOOGLE_STUDIO_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-700 hover:text-[#DC2626]"
                                    title="Abrir Google Studio (Google Ads)"
                                  >
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                    <span>Google Studio</span>
                                  </a>
                                </>
                              ) : (
                                safePortal && (
                                  <a
                                    href={safePortal}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-600 hover:text-[#DC2626]"
                                    title="Abrir portal del proveedor"
                                  >
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                    <span>Portal</span>
                                  </a>
                                )
                              )}

                              <button
                                type="button"
                                onClick={() => handleCopyBrief(order)}
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                                title="Copiar brief del pedido para proveedor externo"
                              >
                                <Copy className="w-3 h-3" aria-hidden="true" />
                                <span>Brief</span>
                              </button>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-4 px-4 align-top text-sm font-mono text-slate-800 tabular-nums whitespace-nowrap">
                        {order.quantityLabel}
                      </td>
                      <td className="py-4 px-4 align-top text-right font-mono text-sm font-medium tabular-nums whitespace-nowrap">
                        {order.paymentMethod === 'gratis' ? (
                          <span className="text-[#15803D]">Gratis</span>
                        ) : order.paymentMethod === 'points' ? (
                          <span className="text-slate-900">{formatPoints(order.pointsPaid)}</span>
                        ) : (
                          <div>
                            <span className="text-slate-900">{formatUsd(order.usdPaid)}</span>
                            {order.cardSummary && (
                              <p className="text-[11px] font-normal text-slate-500 mt-0.5">
                                {order.cardSummary}
                              </p>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top min-w-[140px]">
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                order.status === 'completado'
                                  ? 'bg-[#15803D]'
                                  : order.status === 'cancelado'
                                    ? 'bg-slate-300'
                                    : 'bg-[#DC2626]'
                              }`}
                              style={{ width: `${order.progress}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs text-slate-700 tabular-nums w-9 text-right">
                            {order.progress}%
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 align-top whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${STATUS_TEXT_COLOR[order.status]}`}
                        >
                          {STATUS_LABELS[order.status]}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                        {canManage ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onAdvanceOrder(order.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer min-h-[34px]"
                              title="Avanzar progreso simulado"
                            >
                              <Play className="w-3 h-3" aria-hidden="true" />
                              <span>Avanzar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onCancelOrder(order.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#DC2626] bg-red-50 rounded-lg hover:bg-red-100 cursor-pointer min-h-[34px]"
                              title="Cancelar y reembolsar Points"
                            >
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                              <span>Cancelar</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Sin acciones</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
