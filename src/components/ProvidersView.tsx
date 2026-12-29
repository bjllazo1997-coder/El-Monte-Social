import {
  Check,
  Download,
  ExternalLink,
  Plus,
  Power,
  Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  ALL_SERVICE_CATEGORIES,
  ALL_SOCIAL_NETWORKS,
  CATEGORY_META,
  formatUsd,
  NETWORK_META,
} from '../data/catalog';
import {
  ExternalProvider,
  ProviderVerificationKind,
  ServiceCategory,
  SocialNetwork,
} from '../types';
import { isSafeHttpUrl } from '../utils/socialLinks';

interface ProvidersViewProps {
  providers: ExternalProvider[];
  preferredByNetwork: Partial<Record<SocialNetwork, string>>;
  onAddProvider: (input: Omit<ExternalProvider, 'id' | 'isActive' | 'isBuiltIn'>) => void;
  onToggleProvider: (id: string) => void;
  onDeleteProvider: (id: string) => void;
  onSetPreferred: (network: SocialNetwork, providerId: string) => void;
  onOpenAudit: () => void;
  onNotify: (msg: string) => void;
}

const ALL_NETWORKS = ALL_SOCIAL_NETWORKS;
const ALL_CATEGORIES = ALL_SERVICE_CATEGORIES;

export function ProvidersView({
  providers,
  preferredByNetwork,
  onAddProvider,
  onToggleProvider,
  onDeleteProvider,
  onSetPreferred,
  onOpenAudit,
  onNotify,
}: ProvidersViewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'oficial' | 'humanos' | 'externo'>('all');
  const [networkFilter, setNetworkFilter] = useState<'all' | SocialNetwork>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ServiceCategory>('all');
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [deliveryWindow, setDeliveryWindow] = useState('24–72 horas');
  const [minBudget, setMinBudget] = useState('1.99');
  const [verificationKind, setVerificationKind] =
    useState<ProviderVerificationKind>('curadores-humanos');
  const [qualityNote, setQualityNote] = useState('');
  const [networks, setNetworks] = useState<SocialNetwork[]>([...ALL_SOCIAL_NETWORKS]);
  const [categories, setCategories] = useState<ServiceCategory[]>([...ALL_SERVICE_CATEGORIES]);
  const [confirmedNoBots, setConfirmedNoBots] = useState(false);
  const [formError, setFormError] = useState('');

  const coverage = useMemo(() => {
    const active = providers.filter((p) => p.isActive);
    const coveredNets = new Set<SocialNetwork>();
    const coveredCats = new Set<ServiceCategory>();
    for (const p of active) {
      p.networks.forEach((n) => coveredNets.add(n));
      p.categories.forEach((c) => coveredCats.add(c));
    }
    return {
      activeCount: active.length,
      officialCount: active.filter((p) => p.type === 'oficial').length,
      humanCuratorsCount: active.filter((p) => p.verificationKind === 'curadores-humanos').length,
      externalCount: active.filter((p) => p.type === 'externo').length,
      networksCount: coveredNets.size,
      categoriesCount: coveredCats.size,
    };
  }, [providers]);

  const filtered = useMemo(() => {
    return providers.filter((p) => {
      if (filter === 'active' && !p.isActive) return false;
      if (filter === 'oficial' && p.type !== 'oficial') return false;
      if (filter === 'humanos' && p.verificationKind !== 'curadores-humanos') return false;
      if (filter === 'externo' && p.type !== 'externo') return false;
      if (networkFilter !== 'all' && !p.networks.includes(networkFilter)) return false;
      if (categoryFilter !== 'all' && !p.categories.includes(categoryFilter)) return false;
      return true;
    });
  }, [providers, filter, networkFilter, categoryFilter]);

  const toggleNetwork = (net: SocialNetwork) => {
    setNetworks((prev) =>
      prev.includes(net) ? prev.filter((item) => item !== net) : [...prev, net],
    );
  };

  const toggleCategory = (cat: ServiceCategory) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const rawUrl = websiteUrl.trim();
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;

    if (cleanName.length < 2) {
      setFormError('Ingresa el nombre del proveedor externo.');
      return;
    }
    if (!isSafeHttpUrl(normalizedUrl)) {
      setFormError('Ingresa una dirección web válida (https://...).');
      return;
    }
    if (networks.length === 0) {
      setFormError('Selecciona al menos una red social compatible.');
      return;
    }
    if (categories.length === 0) {
      setFormError('Selecciona al menos un tipo de servicio.');
      return;
    }
    if (!confirmedNoBots) {
      setFormError(
        'Confirma que este servidor opera con personas reales (publicidad oficial o curadores humanos), sin bots ni cuentas falsas.',
      );
      return;
    }

    const parsedMin = Number.parseFloat(minBudget);
    const safeMin = Number.isFinite(parsedMin) && parsedMin >= 0 ? parsedMin : 0;
    const humanOriginMap: Record<ProviderVerificationKind, string> = {
      'curadores-humanos': 'Curadores y creadores humanos',
      'oficial-ads': 'Publicidad oficial · Personas reales',
      'gestion-organica': 'Gestión orgánica multi-red',
    };

    onAddProvider({
      name: cleanName,
      websiteUrl: normalizedUrl,
      type: 'externo',
      verificationKind,
      humanOriginLabel: humanOriginMap[verificationKind],
      networks,
      categories,
      deliveryWindow: deliveryWindow.trim() || '1–3 días',
      minBudgetUsd: safeMin,
      qualityNote:
        qualityNote.trim() || 'Servidor externo registrado para promoción con personas reales.',
    });

    setName('');
    setWebsiteUrl('');
    setDeliveryWindow('24–72 horas');
    setMinBudget('1.99');
    setVerificationKind('curadores-humanos');
    setQualityNote('');
    setNetworks([...ALL_SOCIAL_NETWORKS]);
    setCategories([...ALL_SERVICE_CATEGORIES]);
    setConfirmedNoBots(false);
    setFormError('');
    setShowForm(false);
    onNotify(`Proveedor ${cleanName} agregado correctamente.`);
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        preferredByNetwork,
        providers: providers.map(
          ({
            id,
            name: pName,
            websiteUrl: url,
            type,
            verificationKind: vKind,
            humanOriginLabel,
            networks: nets,
            categories: cats,
            deliveryWindow: dw,
            minBudgetUsd,
            isActive,
          }) => ({
            id,
            name: pName,
            websiteUrl: url,
            type,
            verificationKind: vKind ?? 'gestion-organica',
            humanOriginLabel: humanOriginLabel ?? 'Audiencia real verificable',
            networks: nets,
            categories: cats,
            deliveryWindow: dw,
            minBudgetUsd,
            isActive,
          }),
        ),
      },
      null,
      2,
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = 'el-monte-social-proveedores-externos.json';
    anchor.click();
    URL.revokeObjectURL(href);
    onNotify('Catálogo de proveedores exportado en JSON.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            Servidores genuinos y proveedores humanos
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Directorio exclusivo de plataformas oficiales y redes de curadores o creadores humanos
            reales. Cero bots, cero granjas de clics y verificación directa en tus analíticas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAudit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer min-h-[42px]"
          >
            <span>Panel de auditoría</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer min-h-[42px]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Exportar JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] cursor-pointer min-h-[42px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{showForm ? 'Cerrar formulario' : 'Agregar proveedor'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Redes cubiertas</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#15803D] tabular-nums">
            {coverage.networksCount}/{ALL_NETWORKS.length}
          </p>
          <p className="mt-1 text-xs text-slate-600">Con proveedores activos</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Servicios cubiertos</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#15803D] tabular-nums">
            {coverage.categoriesCount}/{ALL_CATEGORIES.length}
          </p>
          <p className="mt-1 text-xs text-slate-600">Vistas, subs, likes, comentarios...</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Plataformas oficiales</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {coverage.officialCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">Studio, Google, Meta, TikTok...</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Curadores humanos</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#15803D] tabular-nums">
            {coverage.humanCuratorsCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">SubmitHub, Groover, Playlist Push...</p>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 animate-fade-in"
        >
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Registrar proveedor externo
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Por seguridad, las claves API nunca se ingresan en el navegador; cualquier conexión
              directa por API se configura en variables de entorno del servidor.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label htmlFor="prov-name" className="block text-xs font-medium text-slate-700">
                Nombre del proveedor
              </label>
              <input
                id="prov-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Agencia Orgánica Sur"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[42px]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prov-url" className="block text-xs font-medium text-slate-700">
                Portal o sitio web (https)
              </label>
              <input
                id="prov-url"
                type="text"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://proveedor.com"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[42px]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prov-window" className="block text-xs font-medium text-slate-700">
                Tiempo estimado
              </label>
              <input
                id="prov-window"
                type="text"
                value={deliveryWindow}
                onChange={(e) => setDeliveryWindow(e.target.value)}
                placeholder="24–72 horas"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[42px]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prov-min" className="block text-xs font-medium text-slate-700">
                Mínimo estimado (USD)
              </label>
              <input
                id="prov-min"
                type="number"
                step="0.01"
                min="0"
                value={minBudget}
                onChange={(e) => setMinBudget(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[42px] tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="block text-xs font-medium text-slate-700">Redes compatibles</span>
              <button
                type="button"
                onClick={() =>
                  setNetworks(
                    networks.length === ALL_NETWORKS.length ? [] : [...ALL_NETWORKS],
                  )
                }
                className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
              >
                {networks.length === ALL_NETWORKS.length ? 'Quitar todas' : 'Seleccionar todas'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_NETWORKS.map((net) => {
                const selected = networks.includes(net);
                return (
                  <button
                    key={net}
                    type="button"
                    onClick={() => toggleNetwork(net)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer min-h-[36px] ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {NETWORK_META[net].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="block text-xs font-medium text-slate-700">Servicios compatibles</span>
              <button
                type="button"
                onClick={() =>
                  setCategories(
                    categories.length === ALL_CATEGORIES.length ? [] : [...ALL_CATEGORIES],
                  )
                }
                className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
              >
                {categories.length === ALL_CATEGORIES.length ? 'Quitar todos' : 'Seleccionar todos'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_CATEGORIES.map((cat) => {
                const selected = categories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer min-h-[36px] ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {CATEGORY_META[cat].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="prov-origin" className="block text-xs font-medium text-slate-700">
                Origen de audiencia humana
              </label>
              <select
                id="prov-origin"
                value={verificationKind}
                onChange={(e) => setVerificationKind(e.target.value as ProviderVerificationKind)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[42px]"
              >
                <option value="curadores-humanos">Curadores y creadores humanos</option>
                <option value="oficial-ads">Publicidad oficial de la red social</option>
                <option value="gestion-organica">Gestión orgánica multi-red</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="prov-note" className="block text-xs font-medium text-slate-700">
                Nota de calidad o política sin bots
              </label>
              <input
                id="prov-note"
                type="text"
                value={qualityNote}
                onChange={(e) => setQualityNote(e.target.value)}
                placeholder="Ej. Creadores reales verificados en español"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[42px]"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={confirmedNoBots}
              onChange={(e) => {
                setConfirmedNoBots(e.target.checked);
                if (formError) setFormError('');
              }}
              className="mt-0.5 accent-[#15803D]"
            />
            <span>
              Confirmo que este servidor opera exclusivamente con personas reales (publicidad
              oficial o curadores/creadores humanos), sin bots, scripts, cuentas vacías ni granjas
              de clics.
            </span>
          </label>

          {formError && (
            <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] cursor-pointer min-h-[42px]"
            >
              Guardar proveedor
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setFormError('');
              }}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer min-h-[42px]"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: `Todos (${providers.length})` },
              { id: 'humanos', label: `Curadores humanos (${coverage.humanCuratorsCount})` },
              { id: 'oficial', label: 'Oficiales' },
              { id: 'externo', label: 'Externos' },
              { id: 'active', label: 'Activos' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] ${
                filter === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={networkFilter}
            onChange={(e) => setNetworkFilter(e.target.value as 'all' | SocialNetwork)}
            aria-label="Filtrar proveedores por red social"
            className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg text-slate-800 focus:border-[#DC2626] focus:outline-none min-h-[40px]"
          >
            <option value="all">Todas las redes ({ALL_NETWORKS.length})</option>
            {ALL_NETWORKS.map((net) => (
              <option key={net} value={net}>
                {NETWORK_META[net].label}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | ServiceCategory)}
            aria-label="Filtrar proveedores por servicio"
            className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg text-slate-800 focus:border-[#DC2626] focus:outline-none min-h-[40px]"
          >
            <option value="all">Todos los servicios ({ALL_CATEGORIES.length})</option>
            {ALL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_META[cat].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((provider) => {
          const safeHref = isSafeHttpUrl(provider.websiteUrl) ? provider.websiteUrl : null;
          return (
            <article
              key={provider.id}
              className={`bg-white border rounded-2xl p-6 flex flex-col justify-between gap-5 ${
                provider.isActive ? 'border-slate-200/80' : 'border-slate-200/60 opacity-75'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {provider.humanOriginLabel ??
                        (provider.type === 'oficial'
                          ? 'Publicidad oficial · Personas reales'
                          : 'Proveedor externo verificado')}{' '}
                      ·{' '}
                      <span
                        className={
                          provider.isActive ? 'text-[#15803D] font-semibold' : 'text-slate-500'
                        }
                      >
                        {provider.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </p>
                    <h2 className="font-display text-xl font-semibold text-slate-900 mt-1">
                      {provider.name}
                    </h2>
                  </div>

                  <span className="font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap pt-1">
                    Desde {formatUsd(provider.minBudgetUsd)}
                  </span>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">{provider.qualityNote}</p>

                <div className="text-xs text-slate-500 space-y-1 pt-2 border-t border-slate-100">
                  <p>
                    Redes:{' '}
                    <span className="text-slate-800">
                      {provider.networks.length === ALL_NETWORKS.length
                        ? `Todas las redes (${ALL_NETWORKS.length})`
                        : provider.networks.map((n) => NETWORK_META[n].label).join(' · ')}
                    </span>
                  </p>
                  <p>
                    Servicios:{' '}
                    <span className="text-slate-800">
                      {provider.categories.length === ALL_CATEGORIES.length
                        ? `Todos los servicios (${ALL_CATEGORIES.length})`
                        : provider.categories.map((c) => CATEGORY_META[c].label).join(' · ')}
                    </span>
                  </p>
                  <p>
                    Plazo estimado:{' '}
                    <span className="text-slate-800 tabular-nums">{provider.deliveryWindow}</span>
                  </p>
                </div>

                {provider.isActive && (
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    {provider.networks.length > 4 ? (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const net = e.target.value as SocialNetwork;
                          if (!net) return;
                          onSetPreferred(net, provider.id);
                          onNotify(
                            `${provider.name} fijado por defecto para ${NETWORK_META[net].label}.`,
                          );
                          e.target.value = '';
                        }}
                        aria-label={`Fijar ${provider.name} por defecto en una red`}
                        className="px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-800 rounded-lg border border-slate-200 focus:border-[#DC2626] focus:outline-none min-h-[34px] cursor-pointer"
                      >
                        <option value="">Fijar por defecto en una red...</option>
                        {provider.networks.map((net) => (
                          <option key={net} value={net}>
                            {NETWORK_META[net].label}
                            {preferredByNetwork[net] === provider.id ? ' (Actual)' : ''}
                          </option>
                        ))}
                      </select>
                    ) : (
                      provider.networks.map((net) => {
                        const isDefault = preferredByNetwork[net] === provider.id;
                        return (
                          <button
                            key={net}
                            type="button"
                            onClick={() => {
                              onSetPreferred(net, provider.id);
                              onNotify(
                                `${provider.name} fijado por defecto para ${NETWORK_META[net].label}.`,
                              );
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors min-h-[34px] ${
                              isDefault
                                ? 'bg-[#15803D]/10 text-[#15803D]'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {isDefault && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                            <span>
                              {isDefault
                                ? `Por defecto: ${NETWORK_META[net].label}`
                                : `Fijar ${NETWORK_META[net].label}`}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleProvider(provider.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer min-h-[38px]"
                  >
                    <Power className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{provider.isActive ? 'Pausar' : 'Activar'}</span>
                  </button>

                  {!provider.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => onDeleteProvider(provider.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#DC2626] bg-red-50 rounded-lg hover:bg-red-100 cursor-pointer min-h-[38px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Eliminar</span>
                    </button>
                  )}
                </div>

                {safeHref && (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors min-h-[38px]"
                  >
                    <span>Abrir portal</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-xs text-slate-600 leading-relaxed space-y-2">
          <p className="font-semibold text-slate-900">
            Estándar de servidores genuinos y humanos (cero bots)
          </p>
          <p>
            1. <strong className="text-slate-900">Publicidad oficial:</strong> plataformas propias
            como YouTube Studio, Google Ads, Meta Ads o TikTok Promote muestran tu video a personas
            reales en el feed. En YouTube Analytics aparece como Publicidad de YouTube (las horas
            pagadas no suman a las 4,000 horas de monetización).
          </p>
          <p>
            2. <strong className="text-slate-900">Curadores y creadores humanos:</strong>{' '}
            SubmitHub, Groover, Playlist Push, Musosoup, Collabstr, Upfluence y StreamElements
            conectan tu contenido con personas reales que escuchan, revisan o colaboran de forma
            manual.
          </p>
          <p>
            3. <strong className="text-slate-900">Prohibido:</strong> ningún servidor legítimo pide
            tu contraseña, vende cuentas falsas ni envía tráfico automatizado o granjas de clics.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-xs text-slate-600 leading-relaxed space-y-2">
          <p className="font-semibold text-slate-900">Integración segura y transparente</p>
          <p>
            El Monte Social enlaza directamente con estos portales oficiales y redes de curadores
            humanos para que abras tu campaña y exportes tus briefs en JSON. No ejecutamos bots, no
            enviamos clics automáticos ni solicitamos claves API en el navegador.
          </p>
        </div>
      </section>
    </div>
  );
}
