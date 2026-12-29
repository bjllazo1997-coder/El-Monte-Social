export type SocialNetwork =
  | 'youtube'
  | 'instagram'
  | 'tiktok'
  | 'facebook'
  | 'x'
  | 'twitch'
  | 'threads'
  | 'linkedin'
  | 'snapchat'
  | 'pinterest'
  | 'telegram'
  | 'whatsapp'
  | 'discord'
  | 'reddit'
  | 'spotify'
  | 'kick';

export type ServiceCategory =
  | 'vistas'
  | 'suscriptores'
  | 'likes'
  | 'comentarios'
  | 'vista-like'
  | 'horas'
  | 'monetizacion';

export type AppView =
  | 'catalogo'
  | 'planes'
  | 'asistentes'
  | 'calidad'
  | 'pedidos'
  | 'links'
  | 'proveedores'
  | 'billetera';

export type QualityTab = 'verificador' | 'detector' | 'auditoria';

export type AssistantId = 'winston' | 'val' | 'sofi' | 'josue';

export type ProviderType = 'oficial' | 'externo';

export type ProviderVerificationKind =
  | 'oficial-ads'
  | 'curadores-humanos'
  | 'gestion-organica';

export interface ExternalProvider {
  id: string;
  name: string;
  websiteUrl: string;
  type: ProviderType;
  verificationKind?: ProviderVerificationKind;
  humanOriginLabel?: string;
  networks: SocialNetwork[];
  categories: ServiceCategory[];
  deliveryWindow: string;
  minBudgetUsd: number;
  qualityNote: string;
  isActive: boolean;
  isBuiltIn?: boolean;
}

export interface EmailAccount {
  email: string;
  displayName: string;
  connectedAt: string;
}

export interface SavedSocialLink {
  id: string;
  network: SocialNetwork;
  label: string;
  url: string;
  updatedAt: string;
}

export type PriceCode = 'free' | '1.99' | '2.99' | '3.99' | '5.99' | '8.99' | '16.99';

export interface PriceTierMeta {
  code: PriceCode;
  usd: number;
  label: string;
  shortName: string;
  pointsCost: number;
  audience: string;
}

export interface TierOffer {
  priceCode: PriceCode;
  quantityLabel: string;
  quantityValue: number;
  estimatedTime: string;
  pointsCost: number;
}

export interface ServicePackage {
  id: string;
  network: SocialNetwork;
  category: ServiceCategory;
  title: string;
  subtitle: string;
  unitLabel: string;
  retention: string;
  startWindow: string;
  urlPlaceholder: string;
  urlHint: string;
  featuredImage?: string;
  isFeatured?: boolean;
  requiresComments?: boolean;
  tiers: TierOffer[];
}

export interface CartItem {
  cartId: string;
  serviceId: string;
  serviceTitle: string;
  network: SocialNetwork;
  category: ServiceCategory;
  priceCode: PriceCode;
  usd: number;
  pointsCost: number;
  quantityLabel: string;
  estimatedTime: string;
  targetUrl: string;
  providerId?: string;
  providerName?: string;
  audienceLabel?: string;
  targetRegion?: string;
  niche?: string;
  customComments?: string;
}

export type OrderStatus = 'en-cola' | 'en-proceso' | 'completado' | 'cancelado';
export type PaymentMethod = 'points' | 'usd' | 'gratis';

export interface OrderItem {
  id: string;
  serviceId: string;
  serviceTitle: string;
  network: SocialNetwork;
  category: ServiceCategory;
  priceCode: PriceCode;
  usdPaid: number;
  pointsPaid: number;
  paymentMethod: PaymentMethod;
  cardSummary?: string;
  quantityLabel: string;
  targetUrl: string;
  providerId?: string;
  providerName?: string;
  audienceLabel?: string;
  targetRegion?: string;
  niche?: string;
  customComments?: string;
  estimatedTime: string;
  progress: number;
  status: OrderStatus;
  createdAt: string;
}

export type TransactionType = 'bono' | 'recarga' | 'compra' | 'reembolso';

export interface WalletTransaction {
  id: string;
  type: TransactionType;
  concept: string;
  pointsDelta: number;
  usdAmount?: number;
  createdAt: string;
}

export interface PointPack {
  priceCode: Exclude<PriceCode, 'free'>;
  usd: number;
  points: number;
  bonusPoints: number;
  title: string;
  note: string;
}

export type GenuineVerdict = 'consistente' | 'revisar' | 'riesgo';

export interface GenuineCheckRecord {
  id: string;
  network: SocialNetwork;
  target: string;
  followers: number;
  avgViews: number;
  avgLikes: number;
  avgComments: number;
  engagementRate: number;
  viewsToFollowersRate: number;
  signalsPassed: number;
  verdict: GenuineVerdict;
  createdAt: string;
}

export type BotRiskLevel = 'bajo' | 'medio' | 'alto';

export interface BotScanRecord {
  id: string;
  network: SocialNetwork;
  campaignLabel: string;
  totalViews: number;
  retentionPct: number;
  directExternalPct: number;
  likeRatePct: number;
  spikePct: number;
  askedPassword: boolean;
  promisedPaidWatchHours: boolean;
  riskLevel: BotRiskLevel;
  triggeredCount: number;
  createdAt: string;
}

export type ProviderAuditStatus = 'verificado' | 'en-revision' | 'observado' | 'sin-auditar';

export interface ProviderAuditChecks {
  officialDomainHttps: boolean;
  noPasswordRequired: boolean;
  verifiableAnalyticsSource: boolean;
  compliantNoBots: boolean;
}

export interface ProviderAuditRecord {
  providerId: string;
  status: ProviderAuditStatus;
  checks: ProviderAuditChecks;
  notes: string;
  updatedAt: string;
}
