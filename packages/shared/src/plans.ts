import type {
  BillingInterval,
  PaidPlanKey,
  PlanKey,
  RetentionTier
} from "./types.js";

export interface PlanDefinition {
  readonly key: PlanKey;
  readonly name: string;
  readonly tagline: string;
  readonly monthlyPriceUsd: number;
  readonly annualPriceUsd: number;
  readonly monthlyCredits: number;
  readonly requestsPerMinute: number;
  readonly maxSyncBatch: number;
  readonly retentionTier: RetentionTier;
  readonly retentionDays: number;
  readonly customTemplates: number;
  readonly brandKits: number;
  readonly hostedForms: number;
  readonly formsBranded: boolean;
  readonly instantUrlsEnabled: boolean;
  readonly zeroRetentionEnabled: boolean;
  readonly apiKeys: number;
  /**
   * Free-plan renders carry a small "Made with RenderStamp" badge
   * (packages/shared/src/compiler.ts applyRenderWatermark). Set to false to
   * make a plan white-label.
   */
  readonly watermark: boolean;
  readonly highlights: readonly string[];
}

export const RETENTION_TIER_DAYS: Readonly<Record<RetentionTier, number>> = {
  "7d": 7,
  "90d": 90,
  "365d": 365
};

export const PLANS: Readonly<Record<PlanKey, PlanDefinition>> = {
  free: {
    key: "free",
    name: "Free",
    tagline: "Wire RenderStamp into production with no credit card.",
    monthlyPriceUsd: 0,
    annualPriceUsd: 0,
    monthlyCredits: 100,
    requestsPerMinute: 20,
    maxSyncBatch: 5,
    retentionTier: "7d",
    retentionDays: 7,
    customTemplates: 3,
    brandKits: 1,
    hostedForms: 1,
    formsBranded: true,
    instantUrlsEnabled: false,
    zeroRetentionEnabled: false,
    apiKeys: 1,
    watermark: true,
    highlights: [
      "100 documents or @2x images per month",
      "Small \"Made with RenderStamp\" badge on renders",
      "1 Brand Kit and 1 hosted form",
      "Remote MCP server for AI agents",
      "7-day CDN retention"
    ]
  },
  starter: {
    key: "starter",
    name: "Starter",
    tagline: "For indie SaaS and small automation workloads.",
    monthlyPriceUsd: 19,
    annualPriceUsd: 190,
    monthlyCredits: 2000,
    requestsPerMinute: 120,
    maxSyncBatch: 10,
    retentionTier: "90d",
    retentionDays: 90,
    customTemplates: 25,
    brandKits: 1,
    hostedForms: 3,
    formsBranded: false,
    instantUrlsEnabled: true,
    zeroRetentionEnabled: false,
    apiKeys: 3,
    watermark: false,
    highlights: [
      "2,000 documents or @2x images per month",
      "White-label renders, no RenderStamp badge",
      "Signed Instant URLs included",
      "3 white-label hosted forms",
      "25 custom templates",
      "90-day CDN retention"
    ]
  },
  growth: {
    key: "growth",
    name: "Growth",
    tagline: "For B2B SaaS, finance and agencies with privacy needs.",
    monthlyPriceUsd: 79,
    annualPriceUsd: 790,
    monthlyCredits: 12000,
    requestsPerMinute: 300,
    maxSyncBatch: 20,
    retentionTier: "365d",
    retentionDays: 365,
    customTemplates: 150,
    brandKits: 5,
    hostedForms: 25,
    formsBranded: false,
    instantUrlsEnabled: true,
    zeroRetentionEnabled: true,
    apiKeys: 10,
    watermark: false,
    highlights: [
      "12,000 documents or @2x images per month",
      "White-label renders, no RenderStamp badge",
      "Zero-Retention privacy mode",
      "5 Brand Kits and 25 white-label forms",
      "150 custom templates",
      "365-day CDN retention"
    ]
  },
  scale: {
    key: "scale",
    name: "Scale",
    tagline: "For high-volume platforms and multi-brand agencies.",
    monthlyPriceUsd: 199,
    annualPriceUsd: 1990,
    monthlyCredits: 50000,
    requestsPerMinute: 600,
    maxSyncBatch: 20,
    retentionTier: "365d",
    retentionDays: 365,
    customTemplates: 1000,
    brandKits: 25,
    hostedForms: 500,
    formsBranded: false,
    instantUrlsEnabled: true,
    zeroRetentionEnabled: true,
    apiKeys: 50,
    watermark: false,
    highlights: [
      "50,000 documents or @2x images per month",
      "White-label renders, no RenderStamp badge",
      "Zero-Retention privacy mode",
      "25 Brand Kits and 500 white-label forms",
      "1,000 custom templates",
      "365-day CDN retention"
    ]
  }
};

export const PLAN_ORDER = ["free", "starter", "growth", "scale"] as const satisfies readonly PlanKey[];

export const PAID_PLAN_ORDER = ["starter", "growth", "scale"] as const satisfies readonly PaidPlanKey[];

/**
 * Credit metering rules.
 * 1 credit = 1 full document (up to 10 PDF pages) OR 1 image at @2x.
 */
export const CREDIT_COSTS = {
  document: 1,
  image: 1,
  markdownDocument: 1,
  carouselPdf: 1,
  carouselPngPerSlide: 1,
  cacheHit: 0
} as const;

/**
 * Hard render limits enforced on every /v1/render* request.
 */
export const RENDER_LIMITS = {
  maxPayloadBytes: 524288,
  maxViewportWidth: 2400,
  maxViewportHeight: 2400,
  maxDeviceScaleFactor: 2,
  defaultDeviceScaleFactor: 2,
  maxTimeoutMs: 15000,
  defaultTimeoutMs: 15000,
  maxPdfPagesPerCredit: 10,
  maxCarouselSlides: 10,
  carouselWidth: 1080,
  carouselHeight: 1350,
  batchConcurrency: 4,
  maxLoopItems: 500,
  maxRetryAfterSeconds: 12
} as const;

/**
 * Public, IP-keyed rate limits.
 */
export const RATE_LIMITS = {
  publicDemoPerHour: 5,
  formSubmitPerHourPerIp: 15,
  windowSecondsPerMinute: 60,
  windowSecondsPerHour: 3600
} as const;

export const DEFAULT_MAX_DAILY_RENDERS = 400;

export type DodoProductEnvKey =
  | "DODO_PRODUCT_STARTER_MONTHLY"
  | "DODO_PRODUCT_STARTER_ANNUAL"
  | "DODO_PRODUCT_GROWTH_MONTHLY"
  | "DODO_PRODUCT_GROWTH_ANNUAL"
  | "DODO_PRODUCT_SCALE_MONTHLY"
  | "DODO_PRODUCT_SCALE_ANNUAL";

export const DODO_PRODUCT_ENV_KEYS: Readonly<
  Record<PaidPlanKey, Readonly<Record<BillingInterval, DodoProductEnvKey>>>
> = {
  starter: {
    monthly: "DODO_PRODUCT_STARTER_MONTHLY",
    annual: "DODO_PRODUCT_STARTER_ANNUAL"
  },
  growth: {
    monthly: "DODO_PRODUCT_GROWTH_MONTHLY",
    annual: "DODO_PRODUCT_GROWTH_ANNUAL"
  },
  scale: {
    monthly: "DODO_PRODUCT_SCALE_MONTHLY",
    annual: "DODO_PRODUCT_SCALE_ANNUAL"
  }
};

export const ALL_DODO_PRODUCT_ENV_KEYS: readonly DodoProductEnvKey[] = [
  "DODO_PRODUCT_STARTER_MONTHLY",
  "DODO_PRODUCT_STARTER_ANNUAL",
  "DODO_PRODUCT_GROWTH_MONTHLY",
  "DODO_PRODUCT_GROWTH_ANNUAL",
  "DODO_PRODUCT_SCALE_MONTHLY",
  "DODO_PRODUCT_SCALE_ANNUAL"
];

export function isPlanKey(value: unknown): value is PlanKey {
  return typeof value === "string" && (PLAN_ORDER as readonly string[]).includes(value);
}

export function isPaidPlanKey(value: unknown): value is PaidPlanKey {
  return typeof value === "string" && (PAID_PLAN_ORDER as readonly string[]).includes(value);
}

export function isRetentionTier(value: unknown): value is RetentionTier {
  return value === "7d" || value === "90d" || value === "365d";
}

/**
 * Returns the plan definition, falling back to Free for unknown values.
 */
export function getPlan(key: string | null | undefined): PlanDefinition {
  if (isPlanKey(key)) {
    return PLANS[key];
  }
  return PLANS.free;
}

export function planRank(key: PlanKey): number {
  return PLAN_ORDER.indexOf(key);
}

export function isPlanAtLeast(current: PlanKey, required: PlanKey): boolean {
  return planRank(current) >= planRank(required);
}

export function retentionTierForPlan(key: PlanKey): RetentionTier {
  return PLANS[key].retentionTier;
}

export function canUseInstantUrls(key: PlanKey): boolean {
  return PLANS[key].instantUrlsEnabled;
}

/** True when renders on this plan carry the "Made with RenderStamp" badge. */
export function planHasWatermark(key: string | null | undefined): boolean {
  return getPlan(key).watermark;
}

export function canUseZeroRetention(key: PlanKey): boolean {
  return PLANS[key].zeroRetentionEnabled;
}

export function priceFor(key: PlanKey, interval: BillingInterval): number {
  const plan = PLANS[key];
  return interval === "annual" ? plan.annualPriceUsd : plan.monthlyPriceUsd;
}

/**
 * Percentage saved by paying annually (0 for the free plan).
 */
export function annualSavingsPercent(key: PlanKey): number {
  const plan = PLANS[key];
  const yearlyAtMonthly = plan.monthlyPriceUsd * 12;
  if (yearlyAtMonthly <= 0) {
    return 0;
  }
  return Math.round((1 - plan.annualPriceUsd / yearlyAtMonthly) * 100);
}

/**
 * Remaining credits for the current period, never negative.
 */
export function creditsRemaining(key: PlanKey, used: number): number {
  const safeUsed = Number.isFinite(used) && used > 0 ? Math.floor(used) : 0;
  return Math.max(0, PLANS[key].monthlyCredits - safeUsed);
}

/**
 * Lazy monthly quota period key in UTC: "YYYY-MM".
 */
export function periodYm(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/**
 * Daily global circuit-breaker key in UTC: "YYYY-MM-DD".
 */
export function dayYmd(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * ISO timestamp of the next monthly quota reset (1st of next UTC month).
 */
export function nextPeriodResetIso(date: Date = new Date()): string {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1, 0, 0, 0, 0)).toISOString();
}

/**
 * ISO expiry timestamp for an artifact stored under a retention tier prefix.
 */
export function computeExpiresAt(tier: RetentionTier, from: Date = new Date()): string {
  return new Date(from.getTime() + RETENTION_TIER_DAYS[tier] * 86_400_000).toISOString();
}

/**
 * Credits required for a carousel render.
 */
export function carouselCreditCost(format: "pdf" | "png", slideCount: number): number {
  if (format === "pdf") {
    return CREDIT_COSTS.carouselPdf;
  }
  const safeCount = Number.isFinite(slideCount) && slideCount > 0 ? Math.floor(slideCount) : 0;
  return Math.min(safeCount, RENDER_LIMITS.maxCarouselSlides) * CREDIT_COSTS.carouselPngPerSlide;
}
