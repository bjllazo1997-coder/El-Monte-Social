import {
  ArrowRight,
  Clock3,
  Gift,
  Heart,
  Layers,
  MessageSquare,
  Play,
  Search,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ALL_SOCIAL_NETWORKS,
  CATEGORY_META,
  formatPoints,
  formatUsd,
  FREE_DAILY_POINTS,
  HERO_IMAGE,
  NETWORK_META,
  PRICE_TIER_MAP,
  PRICE_TIERS,
  SERVICE_CATALOG,
} from '../data/catalog';
import { AI_ASSISTANTS } from '../data/assistants';
import {
  AssistantId,
  PriceCode,
  QualityTab,
  ServiceCategory,
  ServicePackage,
  SocialNetwork,
} from '../types';
import { NetworkIcon } from './NetworkIcon';

interface CatalogViewProps {
  pointsBalance: number;
  canClaimDailyFree: boolean;
  onClaimDailyFree: () => void;
  onSelectService: (service: ServicePackage, initialTier?: PriceCode) => void;
  onOpenPlans: () => void;
  onOpenWallet: () => void;
  onOpenProviders: () => void;
  onOpenAssistants: (assistantId?: AssistantId) => void;
  onOpenQuality: (tab?: QualityTab) => void;
  selectedPricePreset?: PriceCode;
  initialNetworkFilter?: 'all' | SocialNetwork;
}

const NETWORK_OPTIONS: { id: 'all' | SocialNetwork; label: string }[] = [
  { id: 'all', label: 'Todas (16)' },
  ...ALL_SOCIAL_NETWORKS.map((id) => ({ id, label: NETWORK_META[id].label })),
];

const CATEGORY_OPTIONS: { id: 'all' | ServiceCategory; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'vistas', label: 'Vistas' },
  { id: 'suscriptores', label: 'Suscriptores' },
  { id: 'likes', label: 'Likes' },
  { id: 'comentarios', label: 'Comentarios' },
  { id: 'vista-like', label: 'Vista + Like' },
  { id: 'horas', label: 'Horas' },
  { id: 'monetizacion', label: 'Monetización' },
];

function CategoryGlyph({ category }: { category: ServiceCategory }) {
  const cls = 'w-5 h-5 text-slate-700';
  switch (category) {
    case 'vistas':
      return <Play className={cls} aria-hidden="true" />;
    case 'suscriptores':
      return <UserPlus className={cls} aria-hidden="true" />;
    case 'likes':
      return <Heart className={cls} aria-hidden="true" />;
    case 'comentarios':
      return <MessageSquare className={cls} aria-hidden="true" />;
    case 'vista-like':
      return <Layers className={cls} aria-hidden="true" />;
    case 'horas':
      return <Clock3 className={cls} aria-hidden="true" />;
    case 'monetizacion':
      return <TrendingUp className={cls} aria-hidden="true" />;
  }
}

export function CatalogView({
  pointsBalance,
  canClaimDailyFree,
  onClaimDailyFree,
  onSelectService,
  onOpenPlans,
  onOpenWallet,
  onOpenProviders,
  onOpenAssistants,
  onOpenQuality,
  selectedPricePreset,
  initialNetworkFilter,
}: CatalogViewProps) {
  const [networkFilter, setNetworkFilter] = useState<'all' | SocialNetwork>(
    initialNetworkFilter ?? 'all',
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | ServiceCategory>('all');
  const [activePrice, setActivePrice] = useState<PriceCode>(selectedPricePreset ?? 'free');
  const [searchQuery, setSearchQuery] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const featuredServices = useMemo(
    () => SERVICE_CATALOG.filter((item) => item.isFeatured && item.featuredImage),
    [],
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SERVICE_CATALOG.filter((service) => {
      if (networkFilter !== 'all' && service.network !== networkFilter) return false;
      if (categoryFilter !== 'all' && service.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        service.title.toLowerCase().includes(q) ||
        service.subtitle.toLowerCase().includes(q) ||
        NETWORK_META[service.network].label.toLowerCase().includes(q) ||
        CATEGORY_META[service.category].label.toLowerCase().includes(q)
      );
    });
  }, [networkFilter, categoryFilter, searchQuery]);

  const activeTierMeta = PRICE_TIER_MAP[activePrice];

  const scrollToCatalog = () => {
    document.getElementById('catalogo-servicios')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-12 pb-16">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 lg:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 lg:p-10">
            <div className="space-y-5">
              <p className="text-sm font-medium text-[#DC2626]">
                Plan gratuito para todos · Enfoque orgánico sin bots
              </p>
              <h1
                className="font-display font-semibold tracking-tight text-slate-900 leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.15rem, 3.8vw, 3.45rem)',
                  textWrap: 'balance',
                }}
              >
                Vistas genuinas, suscriptores y monetización sin bots
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Planifica campañas con YouTube Studio y Google Studio (Google Ads) orientadas a
                audiencia real sin bots para vistas, likes, comentarios, vista + like, horas de
                reproducción y monetización. Empieza gratis o elige entre $1.99 y $16.99.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <span>Explorar servicios</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              {canClaimDailyFree ? (
                <button
                  type="button"
                  onClick={onClaimDailyFree}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <Gift className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                  <span>Reclamar +{FREE_DAILY_POINTS} pts gratis</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenPlans}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <span>Comparar planes</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-slate-200 min-h-[280px] lg:min-h-[390px] border border-slate-200/80">
            {!failedImages[HERO_IMAGE] ? (
              <img
                src={HERO_IMAGE}
                alt="Estudio de creador de video preparado para YouTube y redes sociales"
                referrerPolicy="no-referrer"
                onError={() => setFailedImages((prev) => ({ ...prev, [HERO_IMAGE]: true }))}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center p-8 text-slate-700 font-display text-xl">
                El Monte Social
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-200">
                  Precios disponibles en todos los servicios
                </p>
                <p className="font-mono text-sm sm:text-base font-medium text-white tabular-nums mt-1">
                  Gratis · $1.99 · $2.99 · $3.99 · $5.99 · $8.99 · $16.99
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={onOpenWallet}
            className="text-left bg-white border border-slate-200/80 rounded-xl p-5 hover:border-slate-300 transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-slate-500">Saldo El Monte Social</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {formatPoints(pointsBalance)}
            </p>
            <p className="mt-1 text-xs text-slate-600">Canjeable en cualquier red</p>
          </button>

          <button
            type="button"
            onClick={onOpenPlans}
            className="text-left bg-white border border-slate-200/80 rounded-xl p-5 hover:border-slate-300 transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-slate-500">Plan actual</p>
            <p className="mt-1 font-display text-2xl font-semibold text-[#15803D]">Gratuito</p>
            <p className="mt-1 text-xs text-slate-600">Abierto a todos los usuarios</p>
          </button>

          <div className="bg-white border border-slate-200/80 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Rango de paquetes</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              $1.99 – $16.99
            </p>
            <p className="mt-1 text-xs text-slate-600">Más opción $0.00 en todo</p>
          </div>

          <button
            type="button"
            onClick={onOpenProviders}
            className="text-left bg-white border border-slate-200/80 rounded-xl p-5 hover:border-slate-300 transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-slate-500">Proveedores externos</p>
            <p className="mt-1 font-display text-2xl font-semibold text-slate-900">
              Sin bots
            </p>
            <p className="mt-1 text-xs text-slate-600">Gestionar plataformas y API →</p>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
          <span className="font-medium text-slate-900">Control de calidad:</span>
          <button
            type="button"
            onClick={() => onOpenQuality('verificador')}
            className="text-slate-700 hover:text-[#DC2626] underline underline-offset-2 cursor-pointer"
          >
            Verificador de usuarios genuinos
          </button>
          <button
            type="button"
            onClick={() => onOpenQuality('detector')}
            className="text-slate-700 hover:text-[#DC2626] underline underline-offset-2 cursor-pointer"
          >
            Detector de bots y tráfico inválido
          </button>
          <button
            type="button"
            onClick={() => onOpenQuality('auditoria')}
            className="text-slate-700 hover:text-[#DC2626] underline underline-offset-2 cursor-pointer"
          >
            Panel de auditoría de proveedores
          </button>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Colecciones destacadas
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Los tres paquetes más solicitados para YouTube y redes sociales.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPlans}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-900 hover:text-[#DC2626] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <span>Ver tabla de precios completa</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredServices.map((service) => {
            const tier =
              service.tiers.find((t) => t.priceCode === activePrice) ?? service.tiers[0];
            const imgSrc = service.featuredImage!;
            return (
              <article
                key={service.id}
                className="group bg-white border border-slate-200/80 rounded-2xl overflow-hidden flex flex-col hover:border-slate-300 transition-all duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden relative">
                  {!failedImages[imgSrc] ? (
                    <img
                      src={imgSrc}
                      alt={service.title}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [imgSrc]: true }))}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500">
                      <NetworkIcon network={service.network} className="w-10 h-10" />
                    </div>
                  )}
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {NETWORK_META[service.network].label} · {CATEGORY_META[service.category].label}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-slate-900 mt-1.5">
                      {service.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      {service.subtitle}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                        {formatUsd(activeTierMeta.usd)}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">{tier.quantityLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectService(service, activePrice)}
                      className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      {activePrice === 'free' ? 'Usar gratis' : 'Configurar'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold text-[#DC2626]">
              Guías con inteligencia artificial y voz
            </p>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
              Conoce a Winston, Val, Sofi y Josué
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Pregúntales o escúchalos explicar paso a paso cómo funcionan los precios, YouTube
              Studio, el reparador de links, la audiencia sin bots y la app para tu teléfono.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
            <div className="flex items-center gap-2.5">
              {AI_ASSISTANTS.map((guide) => (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => onOpenAssistants(guide.id)}
                  title={`Hablar con ${guide.name}`}
                  className="group flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626] rounded-lg"
                >
                  {!failedImages[guide.avatarUrl] ? (
                    <img
                      src={guide.avatarUrl}
                      alt={guide.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [guide.avatarUrl]: true }))
                      }
                      className="w-14 h-14 rounded-full object-cover object-top border border-slate-200 group-hover:border-[#DC2626] transition-colors"
                    />
                  ) : (
                    <span className="w-14 h-14 rounded-full bg-slate-200 border border-slate-200 group-hover:border-[#DC2626] flex items-center justify-center font-display text-lg font-semibold text-slate-700 transition-colors">
                      {guide.name.charAt(0)}
                    </span>
                  )}
                  <span className="text-xs font-medium text-slate-700 group-hover:text-[#DC2626]">
                    {guide.name}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onOpenAssistants('winston')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <span>Hablar con las 4 IA</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section
        id="catalogo-servicios"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 scroll-mt-20"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Catálogo completo de servicios
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Elige tu nivel de precio para previsualizar cantidades exactas en cada tarjeta.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar red o servicio..."
              aria-label="Buscar red o servicio"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-[#DC2626] focus:outline-none min-h-[42px]"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-xs font-medium text-slate-500 w-24 shrink-0">Precio</span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {PRICE_TIERS.map((tier) => {
                const isSelected = activePrice === tier.code;
                return (
                  <button
                    key={tier.code}
                    type="button"
                    onClick={() => setActivePrice(tier.code)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-mono font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] tabular-nums ${
                      isSelected
                        ? tier.code === 'free'
                          ? 'bg-[#15803D] text-white'
                          : 'bg-[#DC2626] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {tier.code === 'free' ? 'Gratis $0.00' : tier.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-start gap-3">
            <span className="text-xs font-medium text-slate-500 w-24 shrink-0 sm:pt-2.5">Red social</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {NETWORK_OPTIONS.map((opt) => {
                const active = networkFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNetworkFilter(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.id !== 'all' && <NetworkIcon network={opt.id} className="w-3.5 h-3.5" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-xs font-medium text-slate-500 w-24 shrink-0">Categoría</span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {CATEGORY_OPTIONS.map((opt) => {
                const active = categoryFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategoryFilter(opt.id)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] ${
                      active
                        ? 'bg-slate-200/90 text-slate-900'
                        : 'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredServices.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <p className="font-display text-lg font-semibold text-slate-900">
              No hay servicios que coincidan con tu filtro
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Prueba seleccionando otra red social o limpiando la búsqueda.
            </p>
            <button
              type="button"
              onClick={() => {
                setNetworkFilter('all');
                setCategoryFilter('all');
                setSearchQuery('');
              }}
              className="mt-5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer min-h-[40px]"
            >
              Mostrar todos los servicios
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service) => {
              const tier =
                service.tiers.find((t) => t.priceCode === activePrice) ?? service.tiers[0];
              return (
                <article
                  key={service.id}
                  className="bg-white border border-slate-200/80 rounded-2xl p-6 flex flex-col justify-between gap-6 hover:border-slate-300 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                        <CategoryGlyph category={service.category} />
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 pt-1">
                        <NetworkIcon network={service.network} className="w-3.5 h-3.5" />
                        <span>{NETWORK_META[service.network].label}</span>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {CATEGORY_META[service.category].label} · {service.startWindow}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
                        {service.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                        {service.subtitle}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                      <span>{service.retention}</span>
                      <span className="tabular-nums">{tier.estimatedTime}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`font-mono text-lg font-semibold tabular-nums ${
                            activePrice === 'free' ? 'text-[#15803D]' : 'text-slate-900'
                          }`}
                        >
                          {formatUsd(activeTierMeta.usd)}
                        </span>
                        {activePrice !== 'free' && (
                          <span className="font-mono text-xs text-slate-500 tabular-nums">
                            o {tier.pointsCost} pts
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-700 mt-0.5 tabular-nums">
                        {tier.quantityLabel}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectService(service, activePrice)}
                      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] ${
                        activePrice === 'free'
                          ? 'bg-[#15803D] text-white hover:bg-[#166534]'
                          : 'bg-slate-900 text-white hover:bg-[#DC2626]'
                      }`}
                    >
                      {activePrice === 'free' ? 'Usar gratis' : 'Elegir plan'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
