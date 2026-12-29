import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ALL_SOCIAL_NETWORKS, formatDateShort, NETWORK_META } from '../data/catalog';
import {
  BotScanRecord,
  ExternalProvider,
  GenuineCheckRecord,
  ProviderAuditRecord,
  ProviderAuditStatus,
  QualityTab,
  SocialNetwork,
} from '../types';
import {
  AUDIT_CHECK_LABELS,
  AUDIT_STATUS_META,
  BotDetectionResult,
  buildDefaultAuditForProvider,
  detectInvalidTraffic,
  evaluateGenuineAccount,
  GenuineEvaluationResult,
} from '../utils/qualityChecks';
import { isSafeHttpUrl } from '../utils/socialLinks';

interface QualityViewProps {
  initialTab?: QualityTab;
  providers: ExternalProvider[];
  genuineChecks: GenuineCheckRecord[];
  botScans: BotScanRecord[];
  providerAudits: Record<string, ProviderAuditRecord>;
  onAddGenuineCheck: (record: Omit<GenuineCheckRecord, 'id' | 'createdAt'>) => GenuineCheckRecord;
  onRemoveGenuineCheck: (id: string) => void;
  onAddBotScan: (record: Omit<BotScanRecord, 'id' | 'createdAt'>) => BotScanRecord;
  onRemoveBotScan: (id: string) => void;
  onUpdateProviderAudit: (
    providerId: string,
    patch: Partial<Omit<ProviderAuditRecord, 'providerId'>>,
  ) => void;
  onOpenProviders: () => void;
  onNotify: (msg: string) => void;
}

interface YouTubePublicLookup {
  kind: 'channel' | 'video';
  id: string;
  title: string;
  url: string;
  thumbnailUrl?: string;
  publishedAt?: string;
  subscribers?: number | null;
  subscribersHidden?: boolean;
  totalViews?: number;
  videoCount?: number;
  views?: number;
  likes?: number;
  comments?: number;
}

const VERDICT_LABEL: Record<GenuineCheckRecord['verdict'], { label: string; cls: string }> = {
  consistente: { label: 'Consistente', cls: 'text-[#15803D]' },
  revisar: { label: 'Revisar señales', cls: 'text-[#B45309]' },
  riesgo: { label: 'Riesgo alto', cls: 'text-[#DC2626]' },
};

const RISK_LABEL: Record<BotScanRecord['riskLevel'], { label: string; cls: string }> = {
  bajo: { label: 'Bajo', cls: 'text-[#15803D]' },
  medio: { label: 'Medio', cls: 'text-[#B45309]' },
  alto: { label: 'Alto', cls: 'text-[#DC2626]' },
};

export function QualityView({
  initialTab = 'verificador',
  providers,
  genuineChecks,
  botScans,
  providerAudits,
  onAddGenuineCheck,
  onRemoveGenuineCheck,
  onAddBotScan,
  onRemoveBotScan,
  onUpdateProviderAudit,
  onOpenProviders,
  onNotify,
}: QualityViewProps) {
  const [activeTab, setActiveTab] = useState<QualityTab>(initialTab);

  // Genuine user verifier state
  const [vNetwork, setVNetwork] = useState<SocialNetwork>('youtube');
  const [vTarget, setVTarget] = useState('');
  const [vFollowers, setVFollowers] = useState('2500');
  const [vViews, setVViews] = useState('1200');
  const [vLikes, setVLikes] = useState('85');
  const [vComments, setVComments] = useState('12');
  const [vAgeMonths, setVAgeMonths] = useState('14');
  const [vRealProfile, setVRealProfile] = useState(true);
  const [vPostsConstantly, setVPostsConstantly] = useState(true);
  const [vCoherentComments, setVCoherentComments] = useState(true);
  const [vNaturalCurve, setVNaturalCurve] = useState(true);
  const [vPublicTransparency, setVPublicTransparency] = useState(true);
  const [vResult, setVResult] = useState<GenuineEvaluationResult | null>(null);
  const [vError, setVError] = useState('');
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState('');
  const [ytData, setYtData] = useState<YouTubePublicLookup | null>(null);
  const [ytThumbFailed, setYtThumbFailed] = useState(false);

  // Bot & invalid traffic detector state
  const [bNetwork, setBNetwork] = useState<SocialNetwork>('youtube');
  const [bCampaign, setBCampaign] = useState('');
  const [bViews, setBViews] = useState('3000');
  const [bRetention, setBRetention] = useState('38');
  const [bDirectExternal, setBDirectExternal] = useState('18');
  const [bLikeRate, setBLikeRate] = useState('4.2');
  const [bSpike, setBSpike] = useState('22');
  const [bAskedPassword, setBAskedPassword] = useState(false);
  const [bPromisedHours, setBPromisedHours] = useState(false);
  const [bResult, setBResult] = useState<BotDetectionResult | null>(null);
  const [bError, setBError] = useState('');

  // Provider audit panel state
  const [auditFilter, setAuditFilter] = useState<'all' | ProviderAuditStatus>('all');
  const [auditTypeFilter, setAuditTypeFilter] = useState<'all' | 'oficial' | 'externo'>('all');
  const [auditSearch, setAuditSearch] = useState('');
  const [expandedAuditId, setExpandedAuditId] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const getAuditRecord = (provider: ExternalProvider): ProviderAuditRecord =>
    providerAudits[provider.id] ?? buildDefaultAuditForProvider(provider);

  const auditCounts = useMemo(() => {
    let verificado = 0;
    let enRevision = 0;
    let observado = 0;
    let sinAuditar = 0;
    for (const p of providers) {
      const rec = providerAudits[p.id] ?? buildDefaultAuditForProvider(p);
      if (rec.status === 'verificado') verificado += 1;
      else if (rec.status === 'en-revision') enRevision += 1;
      else if (rec.status === 'observado') observado += 1;
      else sinAuditar += 1;
    }
    return { total: providers.length, verificado, enRevision, observado, sinAuditar };
  }, [providers, providerAudits]);

  const filteredAudits = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return providers.filter((p) => {
      const rec = providerAudits[p.id] ?? buildDefaultAuditForProvider(p);
      if (auditFilter !== 'all' && rec.status !== auditFilter) return false;
      if (auditTypeFilter !== 'all' && p.type !== auditTypeFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.websiteUrl.toLowerCase().includes(q) ||
        rec.notes.toLowerCase().includes(q)
      );
    });
  }, [providers, providerAudits, auditFilter, auditTypeFilter, auditSearch]);

  const parseNum = (raw: string): number => {
    const n = Number.parseFloat(raw);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  const handleRunVerifier = (e: FormEvent) => {
    e.preventDefault();
    const target = vTarget.trim();
    if (target.length < 2) {
      setVError('Ingresa el nombre del canal, @usuario o enlace a revisar.');
      return;
    }
    const followers = Math.round(parseNum(vFollowers));
    const avgViews = Math.round(parseNum(vViews));
    const avgLikes = Math.round(parseNum(vLikes));
    const avgComments = Math.round(parseNum(vComments));
    const accountAgeMonths = Math.round(parseNum(vAgeMonths));

    if (avgViews <= 0 && followers <= 0) {
      setVError('Ingresa al menos las vistas promedio o los seguidores.');
      return;
    }

    const result = evaluateGenuineAccount({
      followers,
      avgViews,
      avgLikes,
      avgComments,
      accountAgeMonths,
      hasRealProfile: vRealProfile,
      postsConsistently: vPostsConstantly,
      coherentComments: vCoherentComments,
      naturalGrowthCurve: vNaturalCurve,
      publicTransparency: vPublicTransparency,
    });
    setVError('');
    setVResult(result);
    onAddGenuineCheck({
      network: vNetwork,
      target,
      followers,
      avgViews,
      avgLikes,
      avgComments,
      engagementRate: result.engagementRate,
      viewsToFollowersRate: result.viewsToFollowersRate,
      signalsPassed: result.signalsPassed,
      verdict: result.verdict,
    });
    onNotify(`Verificación guardada para ${target}.`);
  };

  const monthsSince = (isoDate?: string): number | null => {
    if (!isoDate) return null;
    const timestamp = Date.parse(isoDate);
    if (!Number.isFinite(timestamp)) return null;
    const diffMs = Date.now() - timestamp;
    if (diffMs < 0) return 0;
    return Math.max(0, Math.round(diffMs / (1000 * 60 * 60 * 24 * 30.4375)));
  };

  const handleYouTubeLookup = async () => {
    const query = vTarget.trim();
    if (!query) {
      setYtError('Ingresa un @usuario, ID de canal o enlace público de YouTube.');
      return;
    }

    setYtLoading(true);
    setYtError('');
    setYtData(null);
    setYtThumbFailed(false);
    setVError('');

    try {
      const res = await fetch(`/api/youtube/lookup?query=${encodeURIComponent(query)}`);
      const payload = (await res.json().catch(() => null)) as
        | (YouTubePublicLookup & { error?: string })
        | null;

      if (!res.ok || !payload || !('kind' in payload)) {
        setYtError(
          payload?.error || 'No se pudieron consultar los datos públicos de YouTube en este momento.',
        );
        return;
      }

      setYtData(payload);

      if (payload.kind === 'channel') {
        if (typeof payload.subscribers === 'number') {
          setVFollowers(String(payload.subscribers));
        }
        if (
          typeof payload.totalViews === 'number' &&
          typeof payload.videoCount === 'number' &&
          payload.videoCount > 0
        ) {
          setVViews(String(Math.round(payload.totalViews / payload.videoCount)));
        } else if (typeof payload.totalViews === 'number') {
          setVViews(String(payload.totalViews));
        }
        const age = monthsSince(payload.publishedAt);
        if (age !== null) {
          setVAgeMonths(String(age));
        }
        onNotify(`Datos públicos cargados para el canal ${payload.title}.`);
      } else {
        if (typeof payload.views === 'number') setVViews(String(payload.views));
        if (typeof payload.likes === 'number') setVLikes(String(payload.likes));
        if (typeof payload.comments === 'number') setVComments(String(payload.comments));
        onNotify(`Datos públicos cargados para el video ${payload.title}.`);
      }
    } catch {
      setYtError('No fue posible conectar con el servidor para consultar YouTube Data API v3.');
    } finally {
      setYtLoading(false);
    }
  };

  const loadVerifierSample = (kind: 'real' | 'riesgo') => {
    setVError('');
    setYtError('');
    setYtData(null);
    if (kind === 'real') {
      setVTarget('@canalcreador');
      setVFollowers('2800');
      setVViews('1150');
      setVLikes('84');
      setVComments('14');
      setVAgeMonths('18');
      setVRealProfile(true);
      setVPostsConstantly(true);
      setVCoherentComments(true);
      setVNaturalCurve(true);
      setVPublicTransparency(true);
    } else {
      setVTarget('@cuentasospechosa');
      setVFollowers('15000');
      setVViews('900');
      setVLikes('4');
      setVComments('0');
      setVAgeMonths('1');
      setVRealProfile(false);
      setVPostsConstantly(false);
      setVCoherentComments(false);
      setVNaturalCurve(false);
      setVPublicTransparency(true);
    }
  };

  const handleRunDetector = (e: FormEvent) => {
    e.preventDefault();
    const label = bCampaign.trim() || `Campaña ${NETWORK_META[bNetwork].label}`;
    const totalViews = Math.round(parseNum(bViews));
    const retentionPct = Math.min(100, parseNum(bRetention));
    const directExternalPct = Math.min(100, parseNum(bDirectExternal));
    const likeRatePct = Math.min(100, parseNum(bLikeRate));
    const spikePct = Math.min(100, parseNum(bSpike));

    if (totalViews <= 0) {
      setBError('Ingresa el total de vistas recibidas para analizar el tráfico.');
      return;
    }

    const result = detectInvalidTraffic({
      totalViews,
      retentionPct,
      directExternalPct,
      likeRatePct,
      spikePct,
      askedPassword: bAskedPassword,
      promisedPaidWatchHours: bPromisedHours,
    });
    setBError('');
    setBResult(result);
    onAddBotScan({
      network: bNetwork,
      campaignLabel: label,
      totalViews,
      retentionPct,
      directExternalPct,
      likeRatePct,
      spikePct,
      askedPassword: bAskedPassword,
      promisedPaidWatchHours: bPromisedHours,
      riskLevel: result.riskLevel,
      triggeredCount: result.triggeredRules.length,
    });
    onNotify(`Análisis de tráfico guardado: ${result.riskLabel}.`);
  };

  const loadDetectorSample = (kind: 'organico' | 'bot') => {
    setBError('');
    if (kind === 'organico') {
      setBCampaign('Campaña YouTube Studio · Orgánico');
      setBViews('2400');
      setBRetention('42');
      setBDirectExternal('14');
      setBLikeRate('4.8');
      setBSpike('18');
      setBAskedPassword(false);
      setBPromisedHours(false);
    } else {
      setBCampaign('Panel externo no verificado');
      setBViews('12000');
      setBRetention('8');
      setBDirectExternal('86');
      setBLikeRate('0.08');
      setBSpike('90');
      setBAskedPassword(true);
      setBPromisedHours(true);
    }
  };

  const handleCopyDetectorReport = async () => {
    if (!bResult) return;
    const lines = [
      `Reporte de tráfico · El Monte Social`,
      `Campaña: ${bCampaign.trim() || `Campaña ${NETWORK_META[bNetwork].label}`}`,
      `Red: ${NETWORK_META[bNetwork].label}`,
      `Nivel de riesgo: ${bResult.riskLabel}`,
      `Resumen: ${bResult.summary}`,
      bResult.triggeredRules.length > 0
        ? `Reglas activadas:\n${bResult.triggeredRules.map((r) => `- ${r.title}: ${r.detail}`).join('\n')}`
        : 'Sin señales críticas detectadas.',
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onNotify('Reporte de diagnóstico copiado.');
    } catch {
      onNotify('No se pudo copiar automáticamente al portapapeles.');
    }
  };

  const handleExportAuditJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      summary: auditCounts,
      audits: providers.map((p) => {
        const rec = getAuditRecord(p);
        return {
          providerId: p.id,
          name: p.name,
          type: p.type,
          websiteUrl: p.websiteUrl,
          isActive: p.isActive,
          auditStatus: rec.status,
          checks: rec.checks,
          notes: rec.notes,
          updatedAt: rec.updatedAt,
        };
      }),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = 'el-monte-social-auditoria-proveedores.json';
    a.click();
    URL.revokeObjectURL(href);
    onNotify('Auditoría de proveedores exportada en JSON.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 pb-16">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-sm font-medium text-[#15803D]">
            Evaluación local transparente · Sin bots
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            Calidad, verificación y auditoría
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Tres herramientas prácticas para evaluar si una audiencia es genuina, detectar señales
            de tráfico inválido o bots y auditar tus proveedores oficiales y externos.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenProviders}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer self-start lg:self-auto min-h-[42px]"
        >
          <span>Ir a proveedores externos</span>
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
        {(
          [
            { id: 'verificador', label: 'Verificador de usuarios genuinos', Icon: UserCheck },
            { id: 'detector', label: 'Detector de bots y tráfico inválido', Icon: ShieldAlert },
            { id: 'auditoria', label: 'Panel de auditoría de proveedores', Icon: ClipboardCheck },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[42px] ${
                active
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'verificador' && (
        <div className="space-y-8 animate-fade-in">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleRunVerifier}
              className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-7 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    Analizar cuenta o perfil público
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {vNetwork === 'youtube'
                      ? 'Consulta pública opcional con YouTube Data API v3 (sin inicio de sesión con Google). Los datos privados de YouTube Analytics API permanecen desactivados.'
                      : 'Evaluación orientativa local basada en proporciones y señales manuales; no consulta cuentas privadas ni APIs externas.'}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => loadVerifierSample('real')}
                    className="text-[#15803D] font-medium hover:underline cursor-pointer"
                  >
                    Ejemplo real
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => loadVerifierSample('riesgo')}
                    className="text-[#DC2626] font-medium hover:underline cursor-pointer"
                  >
                    Ejemplo sospechoso
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label htmlFor="ver-net" className="block text-xs font-medium text-slate-700">
                    Red social
                  </label>
                  <select
                    id="ver-net"
                    value={vNetwork}
                    onChange={(e) => {
                      const next = e.target.value as SocialNetwork;
                      setVNetwork(next);
                      if (next !== 'youtube') {
                        setYtError('');
                        setYtData(null);
                      }
                    }}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[42px]"
                  >
                    {ALL_SOCIAL_NETWORKS.map((net) => (
                      <option key={net} value={net}>
                        {NETWORK_META[net].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor="ver-target" className="block text-xs font-medium text-slate-700">
                    Canal, @usuario o enlace público
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="ver-target"
                      type="text"
                      value={vTarget}
                      onChange={(e) => {
                        setVTarget(e.target.value);
                        if (vError) setVError('');
                        if (ytError) setYtError('');
                      }}
                      placeholder={
                        vNetwork === 'youtube'
                          ? 'Ej. @youtube o https://youtube.com/watch?v=...'
                          : 'Ej. @tucanal o enlace público'
                      }
                      className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[42px]"
                    />
                    {vNetwork === 'youtube' && (
                      <button
                        type="button"
                        onClick={() => void handleYouTubeLookup()}
                        disabled={ytLoading}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
                      >
                        {ytLoading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            <span>Consultando...</span>
                          </>
                        ) : (
                          <>
                            <Search className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Consultar datos públicos</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {vNetwork === 'youtube' && ytError && (
                <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2 leading-relaxed">
                  {ytError}
                </p>
              )}

              {vNetwork === 'youtube' && ytData && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
                    {ytData.thumbnailUrl && !ytThumbFailed ? (
                      <img
                        src={ytData.thumbnailUrl}
                        alt={ytData.title}
                        referrerPolicy="no-referrer"
                        onError={() => setYtThumbFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserCheck className="w-5 h-5 text-slate-500" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[#15803D]">
                          YouTube Data API v3 ·{' '}
                          {ytData.kind === 'channel' ? 'Canal público' : 'Video público'}
                        </p>
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {ytData.title}
                        </p>
                      </div>
                      {isSafeHttpUrl(ytData.url) && (
                        <a
                          href={ytData.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-[#DC2626] shrink-0"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 tabular-nums font-mono">
                      {ytData.kind === 'channel' ? (
                        <>
                          <span>
                            Suscriptores:{' '}
                            <strong className="text-slate-900">
                              {ytData.subscribersHidden
                                ? 'Oculto por el canal'
                                : typeof ytData.subscribers === 'number'
                                  ? ytData.subscribers.toLocaleString('es-ES')
                                  : 'No disponible'}
                            </strong>
                          </span>
                          <span>
                            Vistas totales:{' '}
                            <strong className="text-slate-900">
                              {typeof ytData.totalViews === 'number'
                                ? ytData.totalViews.toLocaleString('es-ES')
                                : 'No disponible'}
                            </strong>
                          </span>
                          <span>
                            Videos:{' '}
                            <strong className="text-slate-900">
                              {typeof ytData.videoCount === 'number'
                                ? ytData.videoCount.toLocaleString('es-ES')
                                : 'No disponible'}
                            </strong>
                          </span>
                        </>
                      ) : (
                        <>
                          <span>
                            Vistas:{' '}
                            <strong className="text-slate-900">
                              {typeof ytData.views === 'number'
                                ? ytData.views.toLocaleString('es-ES')
                                : 'No disponible'}
                            </strong>
                          </span>
                          <span>
                            Likes:{' '}
                            <strong className="text-slate-900">
                              {typeof ytData.likes === 'number'
                                ? ytData.likes.toLocaleString('es-ES')
                                : 'No disponible'}
                            </strong>
                          </span>
                          <span>
                            Comentarios:{' '}
                            <strong className="text-slate-900">
                              {typeof ytData.comments === 'number'
                                ? ytData.comments.toLocaleString('es-ES')
                                : 'No disponible'}
                            </strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="space-y-1">
                  <label htmlFor="ver-foll" className="block text-xs text-slate-600">
                    Seguidores
                  </label>
                  <input
                    id="ver-foll"
                    type="number"
                    min="0"
                    value={vFollowers}
                    onChange={(e) => setVFollowers(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none tabular-nums min-h-[40px]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ver-views" className="block text-xs text-slate-600">
                    Vistas prom.
                  </label>
                  <input
                    id="ver-views"
                    type="number"
                    min="0"
                    value={vViews}
                    onChange={(e) => setVViews(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none tabular-nums min-h-[40px]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ver-likes" className="block text-xs text-slate-600">
                    Likes prom.
                  </label>
                  <input
                    id="ver-likes"
                    type="number"
                    min="0"
                    value={vLikes}
                    onChange={(e) => setVLikes(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none tabular-nums min-h-[40px]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ver-com" className="block text-xs text-slate-600">
                    Comentarios
                  </label>
                  <input
                    id="ver-com"
                    type="number"
                    min="0"
                    value={vComments}
                    onChange={(e) => setVComments(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none tabular-nums min-h-[40px]"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1 space-y-1">
                  <label htmlFor="ver-age" className="block text-xs text-slate-600">
                    Meses activo
                  </label>
                  <input
                    id="ver-age"
                    type="number"
                    min="0"
                    value={vAgeMonths}
                    onChange={(e) => setVAgeMonths(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none tabular-nums min-h-[40px]"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-700">
                  Señales manuales de usuario genuino
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={vRealProfile}
                      onChange={(e) => setVRealProfile(e.target.checked)}
                      className="mt-0.5 accent-[#15803D]"
                    />
                    <span>Foto de perfil, nombre y biografía reales</span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={vPostsConstantly}
                      onChange={(e) => setVPostsConstantly(e.target.checked)}
                      className="mt-0.5 accent-[#15803D]"
                    />
                    <span>Publica contenido de forma constante</span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={vCoherentComments}
                      onChange={(e) => setVCoherentComments(e.target.checked)}
                      className="mt-0.5 accent-[#15803D]"
                    />
                    <span>Comentarios coherentes con el tema</span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={vNaturalCurve}
                      onChange={(e) => setVNaturalCurve(e.target.checked)}
                      className="mt-0.5 accent-[#15803D]"
                    />
                    <span>Crecimiento gradual sin saltos bruscos</span>
                  </label>
                  <label className="flex items-start gap-2 cursor-pointer sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={vPublicTransparency}
                      onChange={(e) => setVPublicTransparency(e.target.checked)}
                      className="mt-0.5 accent-[#15803D]"
                    />
                    <span>Perfil público con métricas visibles y sin enlaces sospechosos</span>
                  </label>
                </div>
              </div>

              {vError && (
                <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {vError}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer min-h-[44px]"
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                <span>Verificar y guardar resultado</span>
              </button>
            </form>

            <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-7 space-y-5">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Resultado de verificación
              </h2>

              {!vResult ? (
                <p className="text-sm text-slate-600 leading-relaxed py-8 text-center">
                  Completa las métricas de la izquierda y pulsa{' '}
                  <strong className="text-slate-900">Verificar y guardar resultado</strong> para
                  obtener la lectura de autenticidad.
                </p>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-start gap-3">
                    {vResult.verdict === 'consistente' ? (
                      <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
                    ) : vResult.verdict === 'revisar' ? (
                      <AlertTriangle className="w-6 h-6 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="w-6 h-6 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div>
                      <p className={`text-sm font-semibold ${VERDICT_LABEL[vResult.verdict].cls}`}>
                        {vResult.verdictLabel}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Señales cumplidas: {vResult.signalsPassed}/5
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                    <div>
                      <p className="text-xs text-slate-500">Interacción / vistas</p>
                      <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-0.5">
                        {vResult.engagementRate.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Vistas / seguidores</p>
                      <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-0.5">
                        {vResult.viewsToFollowersRate.toFixed(1)}%
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-700">
                    <p className="font-semibold text-slate-900">Observaciones</p>
                    {vResult.observations.map((line) => (
                      <p key={line} className="leading-relaxed">
                        • {line}
                      </p>
                    ))}
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-700">
                    <p className="font-semibold text-slate-900">Recomendaciones</p>
                    {vResult.recommendations.map((line) => (
                      <p key={line} className="leading-relaxed">
                        • {line}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {genuineChecks.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Historial de verificaciones ({genuineChecks.length})
              </h3>
              <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[680px]">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                        <th className="py-3 px-4">Fecha</th>
                        <th className="py-3 px-4">Perfil</th>
                        <th className="py-3 px-4">Red</th>
                        <th className="py-3 px-4 text-right">Interacción</th>
                        <th className="py-3 px-4 text-right">Señales</th>
                        <th className="py-3 px-4">Veredicto</th>
                        <th className="py-3 px-4 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {genuineChecks.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/60">
                          <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {formatDateShort(rec.createdAt)}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900 max-w-[200px] truncate">
                            {rec.target}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {NETWORK_META[rec.network].label}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-right tabular-nums text-slate-800">
                            {rec.engagementRate.toFixed(1)}%
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-right tabular-nums text-slate-700">
                            {rec.signalsPassed}/5
                          </td>
                          <td className={`py-3 px-4 text-xs font-semibold ${VERDICT_LABEL[rec.verdict].cls}`}>
                            {VERDICT_LABEL[rec.verdict].label}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => onRemoveGenuineCheck(rec.id)}
                              aria-label={`Eliminar verificación de ${rec.target}`}
                              className="text-slate-400 hover:text-[#DC2626] p-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === 'detector' && (
        <div className="space-y-8 animate-fade-in">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleRunDetector}
              className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-7 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-slate-900">
                    Analizar señales de bots o tráfico inválido
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Ingresa los datos de tu reporte en YouTube Studio Analytics o de tu proveedor
                    para detectar anomalías según reglas locales transparentes.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => loadDetectorSample('organico')}
                    className="text-[#15803D] font-medium hover:underline cursor-pointer"
                  >
                    Ejemplo orgánico
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => loadDetectorSample('bot')}
                    className="text-[#DC2626] font-medium hover:underline cursor-pointer"
                  >
                    Ejemplo de bots
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label htmlFor="bot-net" className="block text-xs font-medium text-slate-700">
                    Red social
                  </label>
                  <select
                    id="bot-net"
                    value={bNetwork}
                    onChange={(e) => setBNetwork(e.target.value as SocialNetwork)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[42px]"
                  >
                    {ALL_SOCIAL_NETWORKS.map((net) => (
                      <option key={net} value={net}>
                        {NETWORK_META[net].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor="bot-label" className="block text-xs font-medium text-slate-700">
                    Nombre de campaña o proveedor
                  </label>
                  <input
                    id="bot-label"
                    type="text"
                    value={bCampaign}
                    onChange={(e) => setBCampaign(e.target.value)}
                    placeholder="Ej. Video lanzamiento · Google Ads"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[42px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="space-y-1">
                  <label htmlFor="bot-views" className="block text-xs text-slate-600">
                    Vistas totales
                  </label>
                  <input
                    id="bot-views"
                    type="number"
                    min="0"
                    value={bViews}
                    onChange={(e) => setBViews(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none tabular-nums min-h-[40px]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="bot-ret" className="block text-xs text-slate-600">
                    Retención (%)
                  </label>
                  <input
                    id="bot-ret"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={bRetention}
                    onChange={(e) => setBRetention(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none tabular-nums min-h-[40px]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="bot-ext" className="block text-xs text-slate-600">
                    Externo (%)
                  </label>
                  <input
                    id="bot-ext"
                    type="number"
                    min="0"
                    max="100"
                    value={bDirectExternal}
                    onChange={(e) => setBDirectExternal(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none tabular-nums min-h-[40px]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="bot-like" className="block text-xs text-slate-600">
                    Likes (%)
                  </label>
                  <input
                    id="bot-like"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={bLikeRate}
                    onChange={(e) => setBLikeRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none tabular-nums min-h-[40px]"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1 space-y-1">
                  <label htmlFor="bot-spike" className="block text-xs text-slate-600">
                    Pico &lt;1h (%)
                  </label>
                  <input
                    id="bot-spike"
                    type="number"
                    min="0"
                    max="100"
                    value={bSpike}
                    onChange={(e) => setBSpike(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none tabular-nums min-h-[40px]"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs text-slate-700">
                <p className="font-medium text-slate-700">Banderas críticas de seguridad</p>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bAskedPassword}
                    onChange={(e) => setBAskedPassword(e.target.checked)}
                    className="mt-0.5 accent-[#DC2626]"
                  />
                  <span>El proveedor solicitó mi contraseña o acceso privado a la cuenta</span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bPromisedHours}
                    onChange={(e) => setBPromisedHours(e.target.checked)}
                    className="mt-0.5 accent-[#DC2626]"
                  />
                  <span>Promete 4,000 horas de monetización garantizadas usando anuncios pagados</span>
                </label>
              </div>

              {bError && (
                <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {bError}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] transition-colors cursor-pointer min-h-[44px]"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Ejecutar diagnóstico</span>
              </button>
            </form>

            <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-slate-900">
                  Diagnóstico de tráfico
                </h2>
                {bResult && (
                  <button
                    type="button"
                    onClick={() => void handleCopyDetectorReport()}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-[#DC2626] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copiar</span>
                  </button>
                )}
              </div>

              {!bResult ? (
                <p className="text-sm text-slate-600 leading-relaxed py-8 text-center">
                  Ingresa las métricas de retención, tráfico externo y likes para identificar
                  posibles señales de bots o tráfico inválido.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    {bResult.riskLevel === 'bajo' ? (
                      <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
                    ) : bResult.riskLevel === 'medio' ? (
                      <AlertTriangle className="w-6 h-6 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="w-6 h-6 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div>
                      <p className={`text-sm font-semibold ${RISK_LABEL[bResult.riskLevel].cls}`}>
                        {bResult.riskLabel}
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed mt-1">
                        {bResult.summary}
                      </p>
                    </div>
                  </div>

                  {bResult.triggeredRules.length === 0 ? (
                    <p className="text-xs text-[#15803D] bg-green-50 border border-green-200 rounded-xl p-3.5">
                      Ninguna regla de tráfico inválido fue activada con estos valores.
                    </p>
                  ) : (
                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      {bResult.triggeredRules.map((rule) => (
                        <div
                          key={rule.title}
                          className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-1 text-xs"
                        >
                          <p
                            className={`font-semibold ${
                              rule.severity === 'critico' ? 'text-[#DC2626]' : 'text-[#B45309]'
                            }`}
                          >
                            {rule.severity === 'critico' ? 'Crítico' : 'Alerta'} · {rule.title}
                          </p>
                          <p className="text-slate-600 leading-relaxed">{rule.detail}</p>
                          <p className="text-slate-800 leading-relaxed pt-0.5">
                            Acción: {rule.action}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {botScans.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Análisis guardados ({botScans.length})
              </h3>
              <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[680px]">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                        <th className="py-3 px-4">Fecha</th>
                        <th className="py-3 px-4">Campaña</th>
                        <th className="py-3 px-4 text-right">Retención</th>
                        <th className="py-3 px-4 text-right">Externo</th>
                        <th className="py-3 px-4 text-right">Alertas</th>
                        <th className="py-3 px-4">Riesgo</th>
                        <th className="py-3 px-4 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {botScans.map((scan) => (
                        <tr key={scan.id} className="hover:bg-slate-50/60">
                          <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {formatDateShort(scan.createdAt)}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900 max-w-[220px] truncate">
                            {scan.campaignLabel}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-right tabular-nums text-slate-700">
                            {scan.retentionPct.toFixed(1)}%
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-right tabular-nums text-slate-700">
                            {scan.directExternalPct.toFixed(0)}%
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-right tabular-nums text-slate-700">
                            {scan.triggeredCount}
                          </td>
                          <td className={`py-3 px-4 text-xs font-semibold ${RISK_LABEL[scan.riskLevel].cls}`}>
                            {RISK_LABEL[scan.riskLevel].label}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => onRemoveBotScan(scan.id)}
                              aria-label={`Eliminar análisis de ${scan.campaignLabel}`}
                              className="text-slate-400 hover:text-[#DC2626] p-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === 'auditoria' && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Proveedores totales</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {auditCounts.total}
              </p>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Verificados</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#15803D] tabular-nums">
                {auditCounts.verificado}
              </p>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">En revisión</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#B45309] tabular-nums">
                {auditCounts.enRevision}
              </p>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Observados / sin auditar</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#DC2626] tabular-nums">
                {auditCounts.observado + auditCounts.sinAuditar}
              </p>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'verificado', label: 'Verificados' },
                  { id: 'en-revision', label: 'En revisión' },
                  { id: 'observado', label: 'Observados' },
                  { id: 'sin-auditar', label: 'Sin auditar' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAuditFilter(tab.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap min-h-[38px] ${
                    auditFilter === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Buscar proveedor..."
                  aria-label="Buscar proveedor en auditoría"
                  className="pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[38px] w-48"
                />
              </div>

              <select
                value={auditTypeFilter}
                onChange={(e) => setAuditTypeFilter(e.target.value as 'all' | 'oficial' | 'externo')}
                aria-label="Filtrar por tipo de proveedor"
                className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[38px]"
              >
                <option value="all">Oficiales y externos</option>
                <option value="oficial">Solo oficiales</option>
                <option value="externo">Solo externos</option>
              </select>

              <button
                type="button"
                onClick={handleExportAuditJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-[#DC2626] cursor-pointer min-h-[38px]"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Exportar auditoría</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {filteredAudits.map((provider) => {
              const rec = getAuditRecord(provider);
              const passed = AUDIT_CHECK_LABELS.filter((c) => rec.checks[c.key]).length;
              const isExpanded = expandedAuditId === provider.id;
              const safeHref = isSafeHttpUrl(provider.websiteUrl) ? provider.websiteUrl : null;

              return (
                <article
                  key={provider.id}
                  className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-medium text-slate-500">
                        {provider.type === 'oficial' ? 'Oficial' : 'Externo'} ·{' '}
                        <span className={`font-semibold ${AUDIT_STATUS_META[rec.status].textClass}`}>
                          {AUDIT_STATUS_META[rec.status].label}
                        </span>{' '}
                        · Criterios: <span className="font-mono tabular-nums">{passed}/4</span>
                      </p>
                      <h3 className="font-display text-lg font-semibold text-slate-900 truncate">
                        {provider.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Última revisión: {formatDateShort(rec.updatedAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={rec.status}
                        onChange={(e) => {
                          onUpdateProviderAudit(provider.id, {
                            status: e.target.value as ProviderAuditStatus,
                          });
                          onNotify(`Estado de auditoría actualizado para ${provider.name}.`);
                        }}
                        aria-label={`Estado de auditoría para ${provider.name}`}
                        className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg focus:border-[#DC2626] focus:outline-none min-h-[38px] cursor-pointer"
                      >
                        <option value="verificado">Verificado</option>
                        <option value="en-revision">En revisión</option>
                        <option value="observado">Observado</option>
                        <option value="sin-auditar">Sin auditar</option>
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAuditId((curr) => (curr === provider.id ? null : provider.id))
                        }
                        className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer min-h-[38px]"
                      >
                        {isExpanded ? 'Ocultar lista' : 'Editar checklist'}
                      </button>

                      {safeHref && (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Abrir portal de ${provider.name}`}
                          className="inline-flex items-center justify-center w-9 h-9 text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                        >
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-4 border-t border-slate-100 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                        {AUDIT_CHECK_LABELS.map((item) => (
                          <label key={item.key} className="flex items-start gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={rec.checks[item.key]}
                              onChange={(e) => {
                                const nextChecks = {
                                  ...rec.checks,
                                  [item.key]: e.target.checked,
                                };
                                onUpdateProviderAudit(provider.id, { checks: nextChecks });
                              }}
                              className="mt-0.5 accent-[#15803D]"
                            />
                            <span>{item.label}</span>
                          </label>
                        ))}
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`audit-note-${provider.id}`}
                          className="block text-xs font-medium text-slate-700"
                        >
                          Notas de auditoría
                        </label>
                        <textarea
                          id={`audit-note-${provider.id}`}
                          rows={2}
                          value={rec.notes}
                          onChange={(e) =>
                            onUpdateProviderAudit(provider.id, { notes: e.target.value })
                          }
                          placeholder="Registra evidencia de YouTube Analytics, facturas oficiales o alertas..."
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#DC2626] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
