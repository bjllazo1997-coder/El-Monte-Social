import {
  BotRiskLevel,
  ExternalProvider,
  GenuineVerdict,
  ProviderAuditChecks,
  ProviderAuditRecord,
  ProviderAuditStatus,
} from '../types';

export interface GenuineEvaluationInput {
  followers: number;
  avgViews: number;
  avgLikes: number;
  avgComments: number;
  accountAgeMonths: number;
  hasRealProfile: boolean;
  postsConsistently: boolean;
  coherentComments: boolean;
  naturalGrowthCurve: boolean;
  publicTransparency: boolean;
}

export interface GenuineEvaluationResult {
  engagementRate: number;
  viewsToFollowersRate: number;
  signalsPassed: number;
  verdict: GenuineVerdict;
  verdictLabel: string;
  observations: string[];
  recommendations: string[];
}

export function evaluateGenuineAccount(
  input: GenuineEvaluationInput,
): GenuineEvaluationResult {
  const safeFollowers = Math.max(0, input.followers);
  const safeViews = Math.max(0, input.avgViews);
  const safeLikes = Math.max(0, input.avgLikes);
  const safeComments = Math.max(0, input.avgComments);

  const engagementRate =
    safeViews > 0 ? ((safeLikes + safeComments) / safeViews) * 100 : 0;
  const viewsToFollowersRate =
    safeFollowers > 0 ? (safeViews / safeFollowers) * 100 : 0;

  const checks = [
    input.hasRealProfile,
    input.postsConsistently,
    input.coherentComments,
    input.naturalGrowthCurve,
    input.publicTransparency,
  ];
  const signalsPassed = checks.filter(Boolean).length;

  const observations: string[] = [];
  const recommendations: string[] = [];
  let riskPoints = 0;

  if (safeViews > 0) {
    if (engagementRate < 0.8) {
      riskPoints += 2;
      observations.push(
        `La tasa de interacción (${engagementRate.toFixed(1)}%) es muy baja respecto a las vistas reportadas.`,
      );
      recommendations.push(
        'Revisa en las analíticas si las vistas provienen de público interesado en el idioma y temática real.',
      );
    } else if (engagementRate > 30) {
      riskPoints += 2;
      observations.push(
        `La tasa de interacción (${engagementRate.toFixed(1)}%) es inusualmente alta frente al volumen de vistas.`,
      );
      recommendations.push(
        'Comprueba si hubo picos de likes sin comentarios orgánicos ni compartidos.',
      );
    } else {
      observations.push(
        `La interacción (${engagementRate.toFixed(1)}%) se mantiene dentro de un rango habitual para audiencia real.`,
      );
    }
  }

  if (safeFollowers >= 500 && safeViews > 0) {
    if (viewsToFollowersRate < 1.5) {
      riskPoints += 1;
      observations.push(
        `Las vistas promedio representan solo el ${viewsToFollowersRate.toFixed(1)}% de sus seguidores.`,
      );
      recommendations.push(
        'Puede indicar seguidores antiguos inactivos o poca retención en el feed; prioriza alcance orgánico.',
      );
    } else {
      observations.push(
        `Relación vistas/seguidores saludable (${viewsToFollowersRate.toFixed(1)}%).`,
      );
    }
  }

  if (safeLikes >= 100 && safeComments === 0) {
    riskPoints += 2;
    observations.push('Hay likes considerables pero cero comentarios visibles.');
    recommendations.push('Audita comentarios recientes y verifica que la conversación esté habilitada.');
  }

  if (input.accountAgeMonths < 2 && safeFollowers > 10000) {
    riskPoints += 2;
    observations.push('Cuenta muy reciente con un volumen alto de seguidores.');
    recommendations.push('Verifica si el crecimiento provino de un video viral real o de campañas oficiales.');
  }

  if (signalsPassed <= 2) {
    riskPoints += 2;
    recommendations.push('Completa las señales manuales (biografía, constancia y comentarios coherentes) antes de colaborar o comprar.');
  } else if (signalsPassed === 3) {
    riskPoints += 1;
  }

  if (recommendations.length === 0) {
    recommendations.push(
      'Continúa monitoreando el crecimiento semanal en las analíticas oficiales de cada plataforma.',
    );
  }

  let verdict: GenuineVerdict = 'consistente';
  let verdictLabel = 'Perfil consistente con audiencia real';
  if (riskPoints >= 4) {
    verdict = 'riesgo';
    verdictLabel = 'Riesgo alto de audiencia inactiva o artificial';
  } else if (riskPoints >= 2) {
    verdict = 'revisar';
    verdictLabel = 'Revisar señales antes de escalar';
  }

  return {
    engagementRate,
    viewsToFollowersRate,
    signalsPassed,
    verdict,
    verdictLabel,
    observations,
    recommendations,
  };
}

export interface BotDetectionInput {
  totalViews: number;
  retentionPct: number;
  directExternalPct: number;
  likeRatePct: number;
  spikePct: number;
  askedPassword: boolean;
  promisedPaidWatchHours: boolean;
}

export interface TriggeredRule {
  title: string;
  severity: 'critico' | 'alerta';
  detail: string;
  action: string;
}

export interface BotDetectionResult {
  riskLevel: BotRiskLevel;
  riskLabel: string;
  triggeredRules: TriggeredRule[];
  summary: string;
}

export function detectInvalidTraffic(input: BotDetectionInput): BotDetectionResult {
  const rules: TriggeredRule[] = [];

  if (input.askedPassword) {
    rules.push({
      title: 'Solicitud de contraseña o acceso privado',
      severity: 'critico',
      detail: 'Ninguna plataforma oficial ni proveedor legítimo pide tu contraseña para promocionar un video o perfil.',
      action: 'Cancela el contacto, no compartas credenciales y cambia tu contraseña si ya la ingresaste.',
    });
  }

  if (input.promisedPaidWatchHours) {
    rules.push({
      title: 'Promesa incompatible con monetización oficial',
      severity: 'alerta',
      detail: 'Según políticas de YouTube, las horas provenientes de anuncios pagados no suman hacia las 4,000 horas del Programa de Socios.',
      action: 'Usa anuncios oficiales para descubrimiento real, y cultiva horas de reproducción con contenido orgánico.',
    });
  }

  if (input.retentionPct > 0 && input.retentionPct < 15) {
    rules.push({
      title: 'Retención promedio muy baja (<15%)',
      severity: 'critico',
      detail: `Una retención de ${input.retentionPct.toFixed(1)}% suele coincidir con visitas automáticas de pocos segundos o tráfico sin interés real.`,
      action: 'Segmenta mejor por idioma, país y temática en Google Ads / YouTube Studio o pausa la fuente externa.',
    });
  } else if (input.retentionPct >= 15 && input.retentionPct < 25) {
    rules.push({
      title: 'Retención por debajo del promedio orgánico',
      severity: 'alerta',
      detail: `Retención de ${input.retentionPct.toFixed(1)}%. Puede deberse a audiencia fría o a un gancho inicial débil.`,
      action: 'Revisa los primeros 30 segundos del video y compara contra tráfico de búsqueda o sugeridos.',
    });
  }

  if (input.directExternalPct > 60) {
    rules.push({
      title: 'Exceso de tráfico directo o externo sin referencia (>60%)',
      severity: 'critico',
      detail: `El ${input.directExternalPct.toFixed(0)}% de las vistas entra sin provenir de búsqueda, sugeridos ni publicidad oficial verificable.`,
      action: 'En YouTube Studio Analytics confirma que las vistas pagadas aparezcan como Publicidad de YouTube.',
    });
  } else if (input.directExternalPct > 40) {
    rules.push({
      title: 'Tráfico externo elevado (40–60%)',
      severity: 'alerta',
      detail: 'Una porción importante llega fuera del feed nativo; conviene identificar qué sitio exacto la genera.',
      action: 'Etiqueta tus campañas con enlaces limpios y revisa los dominios referentes en analíticas.',
    });
  }

  if (input.spikePct >= 75) {
    rules.push({
      title: 'Pico vertical brusco en menos de 1 hora',
      severity: 'critico',
      detail: `El ${input.spikePct.toFixed(0)}% del volumen entró de golpe, un patrón típico de envíos automatizados o granjas de clics.`,
      action: 'Detén la entrega masiva y prioriza campañas graduales con presupuesto diario controlado.',
    });
  } else if (input.spikePct >= 50) {
    rules.push({
      title: 'Concentración alta de tráfico en poco tiempo',
      severity: 'alerta',
      detail: `El ${input.spikePct.toFixed(0)}% de vistas se concentró en una ventana corta.`,
      action: 'Verifica si coincide con un estreno, notificación a suscriptores o pauta real programada.',
    });
  }

  if (input.totalViews >= 200) {
    if (input.likeRatePct < 0.2) {
      rules.push({
        title: 'Tasa de likes prácticamente nula (<0.2%)',
        severity: 'alerta',
        detail: `Solo ${input.likeRatePct.toFixed(2)}% de interacción con ${input.totalViews.toLocaleString('es-ES')} vistas.`,
        action: 'Confirma si los espectadores realmente consumen el video o abandonan de inmediato.',
      });
    } else if (input.likeRatePct > 35) {
      rules.push({
        title: 'Proporción de likes irreal (>35%)',
        severity: 'critico',
        detail: `Una tasa de ${input.likeRatePct.toFixed(1)}% suele aparecer cuando se compran likes aislados sin vistas reales.`,
        action: 'Mantén una proporción natural entre impresiones, reproducciones y reacciones.',
      });
    }
  }

  const criticalCount = rules.filter((r) => r.severity === 'critico').length;
  let riskLevel: BotRiskLevel = 'bajo';
  let riskLabel = 'Riesgo bajo · Tráfico consistente';
  let summary =
    'Las métricas ingresadas se parecen a un comportamiento de audiencia real. Sigue verificando las fuentes en tus analíticas oficiales.';

  if (criticalCount > 0 || rules.length >= 3) {
    riskLevel = 'alto';
    riskLabel = 'Riesgo alto · Posible tráfico inválido';
    summary =
      'Se detectaron señales críticas compatibles con tráfico automatizado, no verificado o prácticas fuera de política. Pausa fuentes externas dudosas.';
  } else if (rules.length > 0) {
    riskLevel = 'medio';
    riskLabel = 'Riesgo medio · Conviene monitorear';
    summary =
      'Algunas métricas requieren revisión manual en YouTube Studio Analytics o en el panel oficial de tu red antes de invertir más.';
  }

  return {
    riskLevel,
    riskLabel,
    triggeredRules: rules,
    summary,
  };
}

export const AUDIT_CHECK_LABELS: { key: keyof ProviderAuditChecks; label: string }[] = [
  { key: 'officialDomainHttps', label: 'Portal oficial HTTPS legítimo' },
  { key: 'noPasswordRequired', label: 'No pide contraseñas ni acceso privado' },
  { key: 'verifiableAnalyticsSource', label: 'Fuente verificable en Analytics (Publicidad u Orgánico)' },
  { key: 'compliantNoBots', label: 'Política clara sin bots ni granjas de clics' },
];

export const AUDIT_STATUS_META: Record<
  ProviderAuditStatus,
  { label: string; textClass: string }
> = {
  verificado: { label: 'Verificado', textClass: 'text-[#15803D]' },
  'en-revision': { label: 'En revisión', textClass: 'text-[#B45309]' },
  observado: { label: 'Observado', textClass: 'text-[#DC2626]' },
  'sin-auditar': { label: 'Sin auditar', textClass: 'text-slate-500' },
};

export function buildDefaultAuditForProvider(provider: ExternalProvider): ProviderAuditRecord {
  const verifiedExternalIds = new Set([
    'prov-ext-sprizzy',
    'prov-ext-veefly',
    'prov-ext-submithub',
    'prov-ext-groover',
    'prov-ext-playlistpush',
    'prov-ext-musosoup',
    'prov-ext-collabstr',
    'prov-ext-upfluence',
    'prov-ext-streamelements',
  ]);
  const isOfficial = provider.type === 'oficial';
  const isPreVerifiedExternal = verifiedExternalIds.has(provider.id);

  if (isOfficial || isPreVerifiedExternal) {
    return {
      providerId: provider.id,
      status: 'verificado',
      checks: {
        officialDomainHttps: provider.websiteUrl.startsWith('https://'),
        noPasswordRequired: true,
        verifiableAnalyticsSource: true,
        compliantNoBots: true,
      },
      notes: isOfficial
        ? 'Plataforma publicitaria oficial de la propia red social (audiencia humana real).'
        : 'Servidor externo genuino verificado (socios de Google Ads, curadores o creadores humanos reales).',
      updatedAt: '2026-12-29T12:00:00Z',
    };
  }

  if (provider.isBuiltIn) {
    return {
      providerId: provider.id,
      status: 'en-revision',
      checks: {
        officialDomainHttps: provider.websiteUrl.startsWith('https://'),
        noPasswordRequired: true,
        verifiableAnalyticsSource: true,
        compliantNoBots: false,
      },
      notes:
        'Herramienta multi-red legítima para gestión y campañas; verifica tu plan específico y fuente de pauta antes de asignar presupuesto.',
      updatedAt: '2026-12-29T12:00:00Z',
    };
  }

  return {
    providerId: provider.id,
    status: 'sin-auditar',
    checks: {
      officialDomainHttps: provider.websiteUrl.startsWith('https://'),
      noPasswordRequired: true,
      verifiableAnalyticsSource: false,
      compliantNoBots: false,
    },
    notes: '',
    updatedAt: new Date().toISOString(),
  };
}
