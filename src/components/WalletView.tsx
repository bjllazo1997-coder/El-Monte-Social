import { CreditCard, Gift, Mail, RotateCcw, Trash2 } from 'lucide-react';
import {
  formatDateShort,
  formatPoints,
  formatUsd,
  FREE_DAILY_POINTS,
  POINT_PACKS,
} from '../data/catalog';
import { EmailAccount, PointPack, TransactionType, WalletTransaction } from '../types';
import { formatMaskedCardLabel, MaskedDebitCard } from '../utils/debitCard';

interface WalletViewProps {
  account: EmailAccount | null;
  pointsBalance: number;
  canClaimDailyFree: boolean;
  nextClaimAt: number | null;
  transactions: WalletTransaction[];
  savedCards: MaskedDebitCard[];
  onOpenAuth: () => void;
  onClaimDailyFree: () => void;
  onRechargePack: (pack: PointPack) => void;
  onRemoveCard: (cardId: string) => void;
  onResetDemo: () => void;
}

const TX_LABELS: Record<TransactionType, string> = {
  bono: 'Bono gratuito',
  recarga: 'Recarga',
  compra: 'Pedido',
  reembolso: 'Reembolso',
};

function formatRemaining(nextClaimAt: number | null): string {
  if (!nextClaimAt) return '';
  const diff = Math.max(0, nextClaimAt - Date.now());
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours} h ${mins} min`;
}

export function WalletView({
  account,
  pointsBalance,
  canClaimDailyFree,
  nextClaimAt,
  transactions,
  savedCards,
  onOpenAuth,
  onClaimDailyFree,
  onRechargePack,
  onRemoveCard,
  onResetDemo,
}: WalletViewProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            Billetera El Monte Social
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Administra tus Points gratuitos y recarga paquetes exactos entre $1.99 y $16.99.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer self-start sm:self-auto min-h-[38px]"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Restablecer datos locales</span>
        </button>
      </div>

      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
            {account ? (
              <span className="font-display text-lg font-semibold uppercase">
                {account.displayName.charAt(0) || account.email.charAt(0)}
              </span>
            ) : (
              <Mail className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">
              {account ? 'Correo conectado en este dispositivo' : 'Cuenta de correo'}
            </p>
            <p className="font-display text-base font-semibold text-slate-900 truncate">
              {account ? account.displayName : 'Sin correo conectado'}
            </p>
            {account && (
              <p className="font-mono text-xs text-slate-600 truncate">{account.email}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenAuth}
          className="px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto min-h-[42px]"
        >
          {account ? 'Gestionar correo' : 'Conectar correo'}
        </button>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-7 flex flex-col justify-between gap-6">
          <div>
            <p className="text-sm text-slate-300">Saldo disponible</p>
            <p className="mt-2 font-mono text-4xl sm:text-5xl font-semibold tabular-nums tracking-tight">
              {formatPoints(pointsBalance)}
            </p>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Canjea tus Points en vistas, suscriptores, likes, comentarios, vista + like, horas de
            reproducción y monetización en las 16 redes sociales.
          </p>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-7 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-[#15803D]">Plan Gratuito · Disponible para todos</p>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              Bono diario de +{FREE_DAILY_POINTS} Points
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Reclama créditos gratuitos cada 24 horas para probar servicios en YouTube, Instagram,
              TikTok, Facebook, X, Twitch, Threads, LinkedIn, Telegram, Discord, Spotify, Kick y
              más sin ingresar tarjeta.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={!canClaimDailyFree}
              onClick={onClaimDailyFree}
              className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-lg transition-colors min-h-[44px] ${
                canClaimDailyFree
                  ? 'bg-[#15803D] text-white hover:bg-[#166534] cursor-pointer'
                  : 'bg-slate-100 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Gift className="w-4 h-4" aria-hidden="true" />
              <span>
                {canClaimDailyFree
                  ? `Reclamar +${FREE_DAILY_POINTS} Points`
                  : 'Bono de hoy ya reclamado'}
              </span>
            </button>
            {!canClaimDailyFree && nextClaimAt && (
              <span className="text-xs text-slate-500 tabular-nums">
                Próximo reclamo en {formatRemaining(nextClaimAt)}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            Recargar paquetes de Points
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Paga con tarjeta de débito (simulado) en cualquiera de los seis montos de El Monte Social.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {POINT_PACKS.map((pack) => {
            const totalPts = pack.points + pack.bonusPoints;
            return (
              <div
                key={pack.priceCode}
                className="bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {pack.title}
                    </h3>
                    <span className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                      {formatUsd(pack.usd)}
                    </span>
                  </div>
                  <p className="font-mono text-2xl font-semibold text-[#DC2626] tabular-nums">
                    +{new Intl.NumberFormat('es-ES').format(totalPts)} pts
                  </p>
                  <p className="text-xs text-slate-600">{pack.note}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onRechargePack(pack)}
                  className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer min-h-[42px]"
                >
                  <CreditCard className="w-4 h-4" aria-hidden="true" />
                  <span>Pagar {formatUsd(pack.usd)} con débito</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {savedCards.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Tarjetas de débito recordadas
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Solo se conservan la marca y los últimos 4 dígitos en este navegador.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {savedCards.map((card) => (
              <div
                key={card.id}
                className="bg-white border border-slate-200/80 rounded-xl p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatMaskedCardLabel(card.brand, card.last4)}
                  </p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {card.holderName} · {card.expiry}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveCard(card.id)}
                  aria-label={`Eliminar ${formatMaskedCardLabel(card.brand, card.last4)}`}
                  className="text-slate-400 hover:text-[#DC2626] p-1.5 rounded-lg hover:bg-red-50 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          Historial de movimientos
        </h2>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600">Fecha</th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600">Tipo</th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600">Concepto</th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 text-right">
                    Points
                  </th>
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 text-right">
                    USD
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateShort(tx.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {TX_LABELS[tx.type]}
                    </td>
                    <td className="py-3.5 px-4 text-sm text-slate-900">{tx.concept}</td>
                    <td
                      className={`py-3.5 px-4 text-sm font-mono font-medium text-right tabular-nums whitespace-nowrap ${
                        tx.pointsDelta > 0
                          ? 'text-[#15803D]'
                          : tx.pointsDelta < 0
                            ? 'text-[#DC2626]'
                            : 'text-slate-400'
                      }`}
                    >
                      {tx.pointsDelta > 0
                        ? `+${tx.pointsDelta} pts`
                        : tx.pointsDelta < 0
                          ? `${tx.pointsDelta} pts`
                          : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-sm font-mono text-slate-700 text-right tabular-nums whitespace-nowrap">
                      {tx.usdAmount && tx.usdAmount > 0 ? formatUsd(tx.usdAmount) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
