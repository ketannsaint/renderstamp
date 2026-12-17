/**
 * Credit packs: one-time top-ups on top of the monthly plan allowance.
 *
 * Why: a hard monthly quota stops a customer's production renders
 * (invoices, certificates, OG images) in the middle of a month. Top-up packs
 * let them keep going immediately, without a plan change, and turn the quota
 * wall into revenue instead of churn.
 *
 * Rules
 *   - Pack credits never expire and are shared by the whole workspace.
 *   - The monthly plan allowance is always used first; pack credits are used
 *     only when the monthly allowance is exhausted.
 *   - Any plan can buy packs, including Free.
 *   - Per-credit prices are intentionally higher than the subscription that
 *     includes a similar volume, so regular usage still points to a plan.
 *
 * Each pack is a one-time Dodo Payments product. Configure the product ids
 * with the DODO_PRODUCT_CREDITS_* variables; packs whose id is missing are
 * hidden from the Studio and rejected by the API.
 */

export const CREDIT_PACK_KEYS = ["credits_300", "credits_1k", "credits_5k", "credits_25k"] as const;

export type CreditPackKey = (typeof CREDIT_PACK_KEYS)[number];

export type CreditPackEnvKey =
  | "DODO_PRODUCT_CREDITS_300"
  | "DODO_PRODUCT_CREDITS_1K"
  | "DODO_PRODUCT_CREDITS_5K"
  | "DODO_PRODUCT_CREDITS_25K";

export interface CreditPackDefinition {
  readonly key: CreditPackKey;
  readonly name: string;
  readonly credits: number;
  readonly priceUsd: number;
  readonly envKey: CreditPackEnvKey;
  /** Short label for pricing tables, e.g. "Most popular". */
  readonly badge: string | null;
}

export const CREDIT_PACKS: Readonly<Record<CreditPackKey, CreditPackDefinition>> = {
  /** Low-friction first purchase: removes the badge on a small project. */
  credits_300: {
    key: "credits_300",
    name: "300 credits",
    credits: 300,
    priceUsd: 9,
    envKey: "DODO_PRODUCT_CREDITS_300",
    badge: "Starter pack"
  },
  credits_1k: {
    key: "credits_1k",
    name: "1,000 credits",
    credits: 1_000,
    priceUsd: 19,
    envKey: "DODO_PRODUCT_CREDITS_1K",
    badge: null
  },
  credits_5k: {
    key: "credits_5k",
    name: "5,000 credits",
    credits: 5_000,
    priceUsd: 79,
    envKey: "DODO_PRODUCT_CREDITS_5K",
    badge: "Most popular"
  },
  credits_25k: {
    key: "credits_25k",
    name: "25,000 credits",
    credits: 25_000,
    priceUsd: 299,
    envKey: "DODO_PRODUCT_CREDITS_25K",
    badge: "Best value"
  }
};

export const CREDIT_PACK_ORDER: readonly CreditPackKey[] = CREDIT_PACK_KEYS;

export function isCreditPackKey(value: unknown): value is CreditPackKey {
  return typeof value === "string" && (CREDIT_PACK_KEYS as readonly string[]).includes(value);
}

/** Price per credit in US cents, rounded to two decimals (for pricing tables). */
export function creditPackCentsPerCredit(pack: CreditPackDefinition): number {
  return Math.round((pack.priceUsd * 100 * 100) / pack.credits) / 100;
}

/** Usage share (percent of the monthly allowance) that triggers each usage alert email. */
export const USAGE_ALERT_THRESHOLDS = [80, 100] as const;

export type UsageAlertThreshold = (typeof USAGE_ALERT_THRESHOLDS)[number];
