import { ArrowRight, Check, Gift } from 'lucide-react';
import {
  formatPoints,
  FREE_DAILY_POINTS,
  PRICE_TIERS,
  SERVICE_CATALOG,
} from '../data/catalog';
import { PriceCode } from '../types';

interface PlansViewProps {
  canClaimDailyFree: boolean;
  onClaimDailyFree: () => void;
  onChooseTier: (priceCode: PriceCode) => void;
  onOpenWallet: () => void;
}

const MATRIX_ROWS = [
  { id: 'yt-vistas', label: 'Vistas YouTube' },
  { id: 'yt-suscriptores', label: 'Suscriptores YouTube' },
  { id: 'yt-likes', label: 'Likes YouTube' },
  { id: 'yt-comentarios', label: 'Comentarios YouTube' },
  { id: 'yt-vista-like', label: 'Combo Vista + Like' },
  { id: 'yt-horas', label: 'Horas de reproducción' },
  { id: 'yt-monetizacion', label: 'Monetización (Horas + Subs)' },
  { id: 'ig-vista-like', label: 'Instagram Reels (Vista + Like)' },
  { id: 'tt-vistas', label: 'Vistas TikTok' },
];

export function PlansView({
  canClaimDailyFree,
  onClaimDailyFree,
  onChooseTier,
  onOpenWallet,
}: PlansViewProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12 pb-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 space-y-4 flex flex-col justify-center">
          <p className="text-sm font-medium text-[#15803D]">
            Acceso abierto · Sin tarjeta requerida
          </p>
          <h1
            className="font-display font-semibold tracking-tight text-slate-900 leading-[1.1]"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)', textWrap: 'balance' }}
          >
            Un plan gratuito para todos y seis niveles flexibles
          </h1>
          <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
            Cualquier creador puede comenzar gratis en las 16 redes sociales: YouTube, Instagram,
            TikTok, Facebook, X, Twitch, Threads, LinkedIn, Snapchat, Pinterest, Telegram, WhatsApp,
            Discord, Reddit, Spotify y Kick. Elige exactamente entre $1.99, $2.99, $3.99, $5.99,
            $8.99 o $16.99.
          </p>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                Plan Gratuito
              </h2>
              <span className="font-mono text-2xl font-semibold text-[#15803D] tabular-nums">
                $0.00
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Disponible para todos los usuarios desde el primer segundo, con acceso completo a las
              siete categorías de servicio.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-700 pt-2 border-t border-slate-100">
              {[
                `Bono diario de ${formatPoints(FREE_DAILY_POINTS)} en la billetera`,
                'Pruebas gratis en vistas, suscriptores, likes y comentarios',
                'Acceso a combos Vista + Like, horas y muestra de monetización',
                'Compatible con las 16 redes sociales principales y de streaming',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3">
            {canClaimDailyFree ? (
              <button
                type="button"
                onClick={onClaimDailyFree}
                className="inline-flex items-center justify-center gap-2 flex-1 px-4 py-3 text-sm font-medium text-white bg-[#15803D] rounded-lg hover:bg-[#166534] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
              >
                <Gift className="w-4 h-4" aria-hidden="true" />
                <span>Reclamar bono diario</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onChooseTier('free')}
                className="inline-flex items-center justify-center gap-2 flex-1 px-4 py-3 text-sm font-medium text-white bg-[#15803D] rounded-lg hover:bg-[#166534] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
              >
                <span>Usar servicios gratis</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenWallet}
              className="px-4 py-3 text-sm font-medium text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              Ver billetera
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            Niveles de precio exactos
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Selecciona cualquier monto para filtrar el catálogo y ordenar directamente.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PRICE_TIERS.map((tier) => {
            const isFree = tier.code === 'free';
            const isScale = tier.code === '16.99';
            return (
              <div
                key={tier.code}
                className={`bg-white rounded-2xl p-6 flex flex-col justify-between gap-5 border ${
                  isScale
                    ? 'border-[#DC2626]'
                    : isFree
                      ? 'border-[#15803D]/50'
                      : 'border-slate-200/80'
                }`}
              >
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-500">{tier.audience}</p>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      {tier.shortName}
                    </h3>
                    <span
                      className={`font-mono text-xl font-semibold tabular-nums ${
                        isFree ? 'text-[#15803D]' : isScale ? 'text-[#DC2626]' : 'text-slate-900'
                      }`}
                    >
                      {isFree ? '$0.00' : tier.label}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-500 tabular-nums">
                    {isFree ? '0 pts / uso gratuito' : `Equivalente: ${tier.pointsCost} pts`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onChooseTier(tier.code)}
                  className={`w-full px-4 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer min-h-[42px] ${
                    isFree
                      ? 'bg-[#15803D] text-white hover:bg-[#166534]'
                      : isScale
                        ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isFree ? 'Ir al plan gratuito' : `Explorar ${tier.label}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            Matriz comparativa de cantidades
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Valores exactos incluidos en cada nivel para las categorías principales.
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="py-3.5 px-4 text-xs font-semibold text-slate-700 sticky left-0 bg-slate-50">
                    Servicio
                  </th>
                  {PRICE_TIERS.map((tier) => (
                    <th
                      key={tier.code}
                      className={`py-3.5 px-3 text-xs font-mono font-semibold text-right tabular-nums whitespace-nowrap ${
                        tier.code === 'free'
                          ? 'text-[#15803D]'
                          : tier.code === '16.99'
                            ? 'text-[#DC2626]'
                            : 'text-slate-900'
                      }`}
                    >
                      {tier.code === 'free' ? 'Gratis' : tier.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {MATRIX_ROWS.map((row) => {
                  const svc = SERVICE_CATALOG.find((item) => item.id === row.id);
                  if (!svc) return null;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 text-sm font-medium text-slate-900 sticky left-0 bg-white">
                        {row.label}
                      </td>
                      {PRICE_TIERS.map((tier) => {
                        const offer = svc.tiers.find((t) => t.priceCode === tier.code);
                        return (
                          <td
                            key={tier.code}
                            className="py-3.5 px-3 text-xs font-mono text-slate-700 text-right tabular-nums whitespace-nowrap"
                          >
                            {offer?.quantityLabel ?? '—'}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#15803D]">Estándar sin bots · Transparencia</p>
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            Vistas genuinas mediante promoción orgánica
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
            El crecimiento seguro y compatible con la monetización evita tráfico automatizado o
            bots. En El Monte Social cada pedido se estructura con segmentación de región, idioma e interés
            real, listo para campañas en plataformas oficiales como YouTube Studio, Google Studio
            (Google Ads), Meta Ads y TikTok Promote.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-100 text-sm">
          <div className="space-y-1">
            <p className="font-semibold text-slate-900">0% bots ni scripts</p>
            <p className="text-slate-600 text-xs leading-relaxed">
              Las campañas se planifican por descubrimiento orgánico y ritmo gradual para proteger
              tu canal y tu elegibilidad de monetización.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-slate-900">Audiencia segmentada</p>
            <p className="text-slate-600 text-xs leading-relaxed">
              Elige región, idioma español o global y temática específica al configurar cada orden.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold text-slate-900">Modo de simulación local</p>
            <p className="text-slate-600 text-xs leading-relaxed">
              Esta aplicación no genera tráfico externo automático ni realiza cobros reales; sirve
              para planificar, validar enlaces y organizar tus campañas.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
