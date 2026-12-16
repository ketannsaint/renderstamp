import { z } from "zod";

import { ALLOWED_FONT_FAMILIES, CUSTOM_FONT_FAMILY_REGEX } from "./brand.js";
import { CREDIT_PACK_KEYS } from "./credits.js";
import type { PlanDefinition } from "./plans.js";

/* ------------------------------------------------------------------ */
/* Enumerations                                                        */
/* ------------------------------------------------------------------ */

export const PLAN_KEYS = ["free", "starter", "growth", "scale"] as const;
export const PlanKeySchema = z.enum(PLAN_KEYS);
export type PlanKey = (typeof PLAN_KEYS)[number];

export const PAID_PLAN_KEYS = ["starter", "growth", "scale"] as const;
export const PaidPlanKeySchema = z.enum(PAID_PLAN_KEYS);
export type PaidPlanKey = (typeof PAID_PLAN_KEYS)[number];

export const RENDER_FORMATS = ["pdf", "png", "jpeg", "webp"] as const;
export const RenderFormatSchema = z.enum(RENDER_FORMATS);
export type RenderFormat = (typeof RENDER_FORMATS)[number];

export const IMAGE_RENDER_FORMATS = ["png", "jpeg", "webp"] as const;
export const ImageRenderFormatSchema = z.enum(IMAGE_RENDER_FORMATS);
export type ImageRenderFormat = (typeof IMAGE_RENDER_FORMATS)[number];

export const RESPONSE_TYPES = ["url", "binary", "base64"] as const;
export const ResponseTypeSchema = z.enum(RESPONSE_TYPES);
export type ResponseType = (typeof RESPONSE_TYPES)[number];

export const TEMPLATE_KINDS = ["pdf", "image"] as const;
export const TemplateKindSchema = z.enum(TEMPLATE_KINDS);
export type TemplateKind = (typeof TEMPLATE_KINDS)[number];

export const MARKDOWN_THEMES = ["clean", "github", "executive", "academic"] as const;
export const MarkdownThemeSchema = z.enum(MARKDOWN_THEMES);
export type MarkdownTheme = (typeof MARKDOWN_THEMES)[number];

export const RETENTION_TIERS = ["7d", "90d", "365d"] as const;
export const RetentionTierSchema = z.enum(RETENTION_TIERS);
export type RetentionTier = (typeof RETENTION_TIERS)[number];

export const BILLING_INTERVALS = ["monthly", "annual"] as const;
export const BillingIntervalSchema = z.enum(BILLING_INTERVALS);
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export const SUBSCRIPTION_STATUSES = [
  "free",
  "active",
  "past_due",
  "paused",
  "on_hold",
  "cancelled",
  "expired",
  "failed"
] as const;
export const SubscriptionStatusSchema = z.enum(SUBSCRIPTION_STATUSES);
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const RENDER_STATUSES = ["succeeded", "failed"] as const;
export const RenderStatusSchema = z.enum(RENDER_STATUSES);
export type RenderStatus = (typeof RENDER_STATUSES)[number];

export const RENDER_JOB_STATUSES = ["queued", "processing", "completed", "failed"] as const;
export const RenderJobStatusSchema = z.enum(RENDER_JOB_STATUSES);
export type RenderJobStatus = (typeof RENDER_JOB_STATUSES)[number];

export const API_KEY_SCOPES = ["render", "templates:read", "templates:write"] as const;
export const ApiKeyScopeSchema = z.enum(API_KEY_SCOPES);
export type ApiKeyScope = (typeof API_KEY_SCOPES)[number];
export const DEFAULT_API_KEY_SCOPES: readonly ApiKeyScope[] = API_KEY_SCOPES;

export const PAGE_FORMATS = ["a3", "a4", "a5", "letter", "legal", "tabloid"] as const;
export const PageFormatSchema = z.enum(PAGE_FORMATS);
export type PageFormat = (typeof PAGE_FORMATS)[number];

/** Limits shared by the template request schemas and the Worker repository. */
export const MAX_TEMPLATE_HTML_LENGTH = 262_144;
export const MAX_TEMPLATE_CSS_LENGTH = 131_072;
export const MAX_TEMPLATE_DESCRIPTION_LENGTH = 500;
export const MAX_TEMPLATE_CATEGORY_LENGTH = 40;
export const MAX_FORM_SUBMIT_LABEL_LENGTH = 40;
const TEMPLATE_CATEGORY_REGEX = /^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*$/;

/* ------------------------------------------------------------------ */
/* Format helpers                                                      */
/* ------------------------------------------------------------------ */

export const FORMAT_MIME_TYPES: Readonly<Record<RenderFormat, string>> = {
  pdf: "application/pdf",
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp"
};

export const FORMAT_EXTENSIONS: Readonly<Record<RenderFormat, string>> = {
  pdf: "pdf",
  png: "png",
  jpeg: "jpg",
  webp: "webp"
};

export function isImageFormat(format: RenderFormat): format is ImageRenderFormat {
  return format !== "pdf";
}

export function formatFromExtension(extension: string): RenderFormat | null {
  switch (extension.toLowerCase()) {
    case "pdf":
      return "pdf";
    case "png":
      return "png";
    case "jpg":
    case "jpeg":
      return "jpeg";
    case "webp":
      return "webp";
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Validation primitives                                               */
/* ------------------------------------------------------------------ */

import {
  DATA_IMAGE_URI_REGEX,
  HEX_COLOR_REGEX,
  MAX_ASSET_URL_LENGTH,
  MAX_CSS_LENGTH,
  MAX_HTML_LENGTH,
  MAX_MARKDOWN_LENGTH,
  RENDER_ID_REGEX,
  SLUG_REGEX
} from "./constants.js";

export {
  DATA_IMAGE_URI_REGEX,
  HEX_COLOR_REGEX,
  MAX_ASSET_URL_LENGTH,
  MAX_CSS_LENGTH,
  MAX_HTML_LENGTH,
  MAX_MARKDOWN_LENGTH,
  RENDER_ID_REGEX,
  SLUG_REGEX
};

export const HexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_REGEX, "Color must be a 6-digit hex value like #4f46e5.");

export const SlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(SLUG_REGEX, "Slug may contain only lowercase letters, numbers and single hyphens.");

export const IdSchema = z.string().trim().min(1).max(128);

export const EmailSchema = z.string().trim().toLowerCase().email().max(254);

export const FontFamilySchema = z.union([
  z.enum(ALLOWED_FONT_FAMILIES),
  z.string().trim().regex(CUSTOM_FONT_FAMILY_REGEX, "Font family must be an allowlisted Google Font or a 2-48 character custom font name.")
]);

export const DataSchema = z.record(z.string(), z.unknown());

/**
 * Optional asset URL: empty string, https:// URL, or inline data:image URI.
 * Full SSRF checks (private IPs, localhost) are applied by sanitizer.ts.
 */
export const AssetUrlSchema = z
  .string()
  .trim()
  .max(MAX_ASSET_URL_LENGTH)
  .refine(
    (value) =>
      value === "" ||
      value.startsWith("https://") ||
      /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/r\/asset\//.test(value) ||
      DATA_IMAGE_URI_REGEX.test(value),
    { message: "URL must use https://, a workspace asset URL, or a data:image/(png|jpeg|webp|svg+xml) URI." }
  );

export const HttpsUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .url()
  .refine((value) => value.startsWith("https://"), { message: "URL must use https://." });

/* ------------------------------------------------------------------ */
/* JSON Schema (variables_schema)                                      */
/* ------------------------------------------------------------------ */

export type JsonSchemaPrimitiveType =
  | "string"
  | "number"
  | "integer"
  | "boolean"
  | "array"
  | "object"
  | "null";

export type VariableWidget =
  | "text"
  | "textarea"
  | "number"
  | "checkbox"
  | "color"
  | "image_url"
  | "url"
  | "email"
  | "date"
  | "list";

export interface JsonSchemaProperty {
  type: JsonSchemaPrimitiveType;
  title?: string | undefined;
  description?: string | undefined;
  format?: string | undefined;
  default?: unknown;
  enum?: readonly (string | number)[] | undefined;
  examples?: readonly unknown[] | undefined;
  minimum?: number | undefined;
  maximum?: number | undefined;
  minItems?: number | undefined;
  maxItems?: number | undefined;
  items?: JsonSchemaProperty | undefined;
  properties?: Record<string, JsonSchemaProperty> | undefined;
  required?: string[] | undefined;
  "x-rc-widget"?: VariableWidget | undefined;
}

export interface JsonSchemaObject {
  type: "object";
  title?: string | undefined;
  description?: string | undefined;
  properties: Record<string, JsonSchemaProperty>;
  required: string[];
  additionalProperties?: boolean | undefined;
}

export const EMPTY_JSON_SCHEMA: JsonSchemaObject = {
  type: "object",
  properties: {},
  required: []
};

/**
 * Structural validation for user-supplied variables_schema payloads.
 */
export const JsonSchemaObjectSchema = z
  .object({
    type: z.literal("object"),
    title: z.string().max(200).optional(),
    description: z.string().max(2000).optional(),
    properties: z.record(z.string(), z.record(z.string(), z.unknown())),
    required: z.array(z.string().max(128)).max(500).default([]),
    additionalProperties: z.boolean().optional()
  })
  .passthrough();

/* ------------------------------------------------------------------ */
/* Core entity records (§4.2)                                          */
/* ------------------------------------------------------------------ */

export interface BrandKit {
  id: string;
  workspace_id: string;
  name: string;
  logo_url: string;
  primary_color: string;
  accent_color: string;
  text_color: string;
  font_family: string;
  footer_text: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface TemplateRecord {
  id: string;
  workspace_id: string | null;
  slug: string;
  name: string;
  description: string;
  category: string;
  kind: TemplateKind;
  default_format: RenderFormat;
  width: number;
  height: number;
  page_format: string;
  landscape: boolean;
  html: string;
  css: string;
  visual_json?: string | null | undefined;
  variables_schema: JsonSchemaObject;
  sample_data: Record<string, unknown>;
  version: number;
  is_builtin: boolean;
  created_at?: string | undefined;
  updated_at?: string | undefined;
}

export interface TemplateVersionRecord {
  id: string;
  template_id: string;
  version: number;
  html: string;
  css: string;
  visual_json?: string | null | undefined;
  variables_schema: JsonSchemaObject;
  created_at: string;
}

export interface HostedFormRecord {
  id: string;
  workspace_id: string;
  template_id: string;
  slug: string;
  title: string;
  description: string;
  default_format: RenderFormat;
  submit_label: string;
  require_passcode: boolean;
  active: boolean;
  submission_count: number;
  created_at: string;
}

export interface RenderResultUrl {
  id: string;
  url: string;
  format: RenderFormat;
  size_bytes: number;
  width: number | null;
  height: number | null;
  render_ms: number;
  browser_ms: number;
  cached: boolean;
  zero_retention: boolean;
  expires_at: string | null;
  credits_used: number;
  credits_remaining: number;
}

export interface RenderResultBase64 {
  id: string;
  format: RenderFormat;
  mime_type: string;
  base64: string;
  size_bytes: number;
  render_ms: number;
  browser_ms: number;
  cached: boolean;
  zero_retention: boolean;
  credits_used: number;
  credits_remaining: number;
}

export interface UserPublic {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
}

export interface WorkspacePublic {
  id: string;
  name: string;
  slug: string;
  plan: PlanKey;
  subscription_status: SubscriptionStatus;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApiKeyRecord {
  id: string;
  workspace_id: string;
  name: string;
  key_prefix: string;
  scopes: ApiKeyScope[];
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface RenderLogRecord {
  id: string;
  workspace_id: string;
  template_id: string | null;
  template_version: number | null;
  format: RenderFormat;
  url: string | null;
  size_bytes: number;
  width: number | null;
  height: number | null;
  render_ms: number;
  browser_ms: number;
  cached: boolean;
  zero_retention: boolean;
  status: RenderStatus;
  error_code: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface UsageSummary {
  plan: PlanKey;
  period_ym: string;
  credits_used: number;
  credits_limit: number;
  /** Credits available right now: unused monthly allowance plus purchased pack credits. */
  credits_remaining: number;
  /** Purchased pack credits (never expire; used after the monthly allowance). */
  credit_balance: number;
  cached_hits: number;
  cache_hit_rate: number;
  browser_ms_total: number;
  resets_at: string;
}

/* ------------------------------------------------------------------ */
/* Render request schemas                                              */
/* ------------------------------------------------------------------ */

export const PdfMarginSchema = z
  .object({
    top: z.string().trim().max(16).optional(),
    right: z.string().trim().max(16).optional(),
    bottom: z.string().trim().max(16).optional(),
    left: z.string().trim().max(16).optional()
  })
  .strict();

export const RenderOptionsSchema = z
  .object({
    width: z.number().int().min(1).max(2400).optional(),
    height: z.number().int().min(1).max(2400).optional(),
    scale: z.number().int().min(1).max(2).optional(),
    quality: z.number().int().min(1).max(100).optional(),
    page_format: PageFormatSchema.optional(),
    landscape: z.boolean().optional(),
    margin: PdfMarginSchema.optional(),
    print_background: z.boolean().optional(),
    omit_background: z.boolean().optional(),
    full_page: z.boolean().optional(),
    display_header_footer: z.boolean().optional(),
    header_template: z.string().max(8192).optional(),
    footer_template: z.string().max(8192).optional(),
    timeout_ms: z.number().int().min(1000).max(15000).optional(),
    wait_until: z.enum(["load", "domcontentloaded", "networkidle2", "networkidle0"]).optional(),
    filename: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .regex(/^[A-Za-z0-9._-]+$/, "Filename may contain only letters, numbers, dots, underscores and hyphens.")
      .optional()
  })
  .strict();
export type RenderOptions = z.infer<typeof RenderOptionsSchema>;

function zeroRetentionRefinement(
  value: { zero_retention: boolean; response_type: ResponseType },
  ctx: z.RefinementCtx
): void {
  if (value.zero_retention && value.response_type === "url") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["zero_retention"],
      message: 'zero_retention requires response_type "binary" or "base64".'
    });
  }
}

export const RenderRequestSchema = z
  .object({
    template_id: IdSchema,
    version: z.number().int().positive().optional(),
    brand_kit_id: IdSchema.optional(),
    format: RenderFormatSchema.optional(),
    response_type: ResponseTypeSchema.default("url"),
    cache: z.boolean().default(true),
    zero_retention: z.boolean().default(false),
    data: DataSchema.default({}),
    options: RenderOptionsSchema.optional()
  })
  .strict()
  .superRefine(zeroRetentionRefinement);
export type RenderRequest = z.infer<typeof RenderRequestSchema>;

export const RenderHtmlRequestSchema = z
  .object({
    html: z.string().min(1).max(MAX_HTML_LENGTH),
    css: z.string().max(MAX_CSS_LENGTH).default(""),
    format: RenderFormatSchema.default("pdf"),
    response_type: ResponseTypeSchema.default("url"),
    cache: z.boolean().default(true),
    zero_retention: z.boolean().default(false),
    brand_kit_id: IdSchema.optional(),
    data: DataSchema.default({}),
    options: RenderOptionsSchema.optional()
  })
  .strict()
  .superRefine(zeroRetentionRefinement);
export type RenderHtmlRequest = z.infer<typeof RenderHtmlRequestSchema>;

export const RenderMarkdownRequestSchema = z
  .object({
    markdown: z.string().min(1).max(MAX_MARKDOWN_LENGTH),
    title: z.string().trim().max(200).optional(),
    theme: MarkdownThemeSchema.default("clean"),
    format: z.enum(["pdf", "png"]).default("pdf"),
    response_type: ResponseTypeSchema.default("url"),
    cache: z.boolean().default(true),
    zero_retention: z.boolean().default(false),
    brand_kit_id: IdSchema.optional(),
    options: RenderOptionsSchema.optional()
  })
  .strict()
  .superRefine(zeroRetentionRefinement);
export type RenderMarkdownRequest = z.infer<typeof RenderMarkdownRequestSchema>;

export const CarouselSlideSchema = z
  .object({
    badge: z.string().trim().max(60).optional(),
    headline: z.string().trim().min(1).max(200),
    body: z.string().trim().max(1200).optional(),
    points: z.array(z.string().trim().min(1).max(240)).max(6).optional(),
    image_url: AssetUrlSchema.optional()
  })
  .strict();
export type CarouselSlide = z.infer<typeof CarouselSlideSchema>;

export const RenderCarouselRequestSchema = z
  .object({
    slides: z.array(CarouselSlideSchema).min(1).max(10),
    author_name: z.string().trim().max(80).optional(),
    author_handle: z.string().trim().max(80).optional(),
    format: z.enum(["pdf", "png"]).default("pdf"),
    brand_kit_id: IdSchema.optional(),
    response_type: ResponseTypeSchema.default("url"),
    cache: z.boolean().default(true)
  })
  .strict();
export type RenderCarouselRequest = z.infer<typeof RenderCarouselRequestSchema>;

export const BatchRenderRequestSchema = z
  .object({
    template_id: IdSchema,
    version: z.number().int().positive().optional(),
    brand_kit_id: IdSchema.optional(),
    format: RenderFormatSchema.optional(),
    items: z.array(DataSchema).min(1).max(20),
    webhook_url: HttpsUrlSchema.optional(),
    cache: z.boolean().default(true),
    options: RenderOptionsSchema.optional()
  })
  .strict();
export type BatchRenderRequest = z.infer<typeof BatchRenderRequestSchema>;

export const DemoRenderRequestSchema = z
  .object({
    template_id: IdSchema,
    format: RenderFormatSchema.optional(),
    data: DataSchema.default({})
  })
  .strict();
export type DemoRenderRequest = z.infer<typeof DemoRenderRequestSchema>;

/* ------------------------------------------------------------------ */
/* Studio request schemas                                              */
/* ------------------------------------------------------------------ */

export const BrandKitInputSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    logo_url: AssetUrlSchema.default(""),
    primary_color: HexColorSchema.default("#1e293b"),
    accent_color: HexColorSchema.default("#4f46e5"),
    text_color: HexColorSchema.default("#0f172a"),
    font_family: FontFamilySchema.default("Inter"),
    footer_text: z.string().trim().max(300).default(""),
    is_default: z.boolean().optional()
  })
  .strict();
export type BrandKitInput = z.infer<typeof BrandKitInputSchema>;

export const BrandKitPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    logo_url: AssetUrlSchema.optional(),
    primary_color: HexColorSchema.optional(),
    accent_color: HexColorSchema.optional(),
    text_color: HexColorSchema.optional(),
    font_family: FontFamilySchema.optional(),
    footer_text: z.string().trim().max(300).optional(),
    is_default: z.boolean().optional()
  })
  .strict();
export type BrandKitPatch = z.infer<typeof BrandKitPatchSchema>;

export const TemplateInputSchema = z
  .object({
    slug: SlugSchema.optional(),
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(MAX_TEMPLATE_DESCRIPTION_LENGTH).default(""),
    category: z.string().trim().min(1).max(MAX_TEMPLATE_CATEGORY_LENGTH).regex(TEMPLATE_CATEGORY_REGEX).default("custom"),
    kind: TemplateKindSchema,
    default_format: RenderFormatSchema.optional(),
    width: z.number().int().min(1).max(2400).default(1200),
    height: z.number().int().min(1).max(2400).default(630),
    page_format: PageFormatSchema.default("a4"),
    landscape: z.boolean().default(false),
    html: z.string().min(1).max(MAX_TEMPLATE_HTML_LENGTH),
    css: z.string().max(MAX_TEMPLATE_CSS_LENGTH).default(""),
    visual_json: z.string().max(262_144).nullable().optional(),
    variables_schema: JsonSchemaObjectSchema.optional(),
    sample_data: DataSchema.default({})
  })
  .strict();
export type TemplateInput = z.infer<typeof TemplateInputSchema>;

export const TemplatePatchSchema = z
  .object({
    slug: SlugSchema.optional(),
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(MAX_TEMPLATE_DESCRIPTION_LENGTH).optional(),
    category: z.string().trim().min(1).max(MAX_TEMPLATE_CATEGORY_LENGTH).regex(TEMPLATE_CATEGORY_REGEX).optional(),
    kind: TemplateKindSchema.optional(),
    default_format: RenderFormatSchema.optional(),
    width: z.number().int().min(1).max(2400).optional(),
    height: z.number().int().min(1).max(2400).optional(),
    page_format: PageFormatSchema.optional(),
    landscape: z.boolean().optional(),
    html: z.string().min(1).max(MAX_TEMPLATE_HTML_LENGTH).optional(),
    css: z.string().max(MAX_TEMPLATE_CSS_LENGTH).optional(),
    visual_json: z.string().max(262_144).nullable().optional(),
    variables_schema: JsonSchemaObjectSchema.optional(),
    sample_data: DataSchema.optional()
  })
  .strict();
export type TemplatePatch = z.infer<typeof TemplatePatchSchema>;

export const HostedFormInputSchema = z
  .object({
    template_id: IdSchema,
    slug: SlugSchema.optional(),
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(1000).default(""),
    default_format: RenderFormatSchema.default("pdf"),
    submit_label: z.string().trim().min(1).max(MAX_FORM_SUBMIT_LABEL_LENGTH).default("Generate Document"),
    passcode: z.string().min(4).max(64).nullable().optional(),
    active: z.boolean().default(true)
  })
  .strict();
export type HostedFormInput = z.infer<typeof HostedFormInputSchema>;

export const HostedFormPatchSchema = z
  .object({
    template_id: IdSchema.optional(),
    slug: SlugSchema.optional(),
    title: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    default_format: RenderFormatSchema.optional(),
    submit_label: z.string().trim().min(1).max(MAX_FORM_SUBMIT_LABEL_LENGTH).optional(),
    passcode: z.string().min(4).max(64).nullable().optional(),
    active: z.boolean().optional()
  })
  .strict();
export type HostedFormPatch = z.infer<typeof HostedFormPatchSchema>;

export const FormSubmitSchema = z
  .object({
    data: DataSchema.default({}),
    format: RenderFormatSchema.optional(),
    passcode: z.string().max(64).optional(),
    download: z.boolean().default(false),
    submitter_email: z.string().email().max(254).optional()
  })
  .strict();
export type FormSubmit = z.infer<typeof FormSubmitSchema>;

export const ApiKeyCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    scopes: z.array(ApiKeyScopeSchema).min(1).max(3).optional()
  })
  .strict();
export type ApiKeyCreate = z.infer<typeof ApiKeyCreateSchema>;

export const RenderPreviewRequestSchema = z
  .object({
    template_id: IdSchema.optional(),
    html: z.string().min(1).max(MAX_HTML_LENGTH).optional(),
    css: z.string().max(MAX_CSS_LENGTH).default(""),
    kind: TemplateKindSchema.optional(),
    width: z.number().int().min(1).max(2400).optional(),
    height: z.number().int().min(1).max(2400).optional(),
    format: RenderFormatSchema.default("png"),
    brand_kit_id: IdSchema.optional(),
    data: DataSchema.default({}),
    options: RenderOptionsSchema.optional()
  })
  .strict()
  .refine((value) => value.template_id !== undefined || value.html !== undefined, {
    message: "Provide either template_id or html.",
    path: ["template_id"]
  });
export type RenderPreviewRequest = z.infer<typeof RenderPreviewRequestSchema>;

export const GenerateTemplateRequestSchema = z
  .object({
    html: z.string().min(1).max(MAX_HTML_LENGTH).optional(),
    prompt: z.string().trim().min(1).max(4000).optional(),
    image_base64: z.string().min(4).max(2_800_000).optional(),
    image_mime: z.enum(["image/png", "image/jpeg", "image/webp"]).optional(),
    name: z.string().trim().min(1).max(120).optional(),
    kind: TemplateKindSchema.default("pdf")
  })
  .strict()
  .refine((value) => value.html !== undefined || value.prompt !== undefined || value.image_base64 !== undefined, {
    message: "Provide HTML, a prompt or an image.",
    path: ["html"]
  });
export type GenerateTemplateRequest = z.infer<typeof GenerateTemplateRequestSchema>;

/* ------------------------------------------------------------------ */
/* Auth & billing request schemas                                      */
/* ------------------------------------------------------------------ */

export const RegisterRequestSchema = z
  .object({
    email: EmailSchema,
    password: z.string().min(8).max(128),
    name: z.string().trim().min(1).max(120)
  })
  .strict();
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z
  .object({
    email: EmailSchema,
    password: z.string().min(1).max(128)
  })
  .strict();
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

/** Studio path ("/app/...") to open after sign-in; validated again on the server. */
export const AppNextPathSchema = z.string().max(512);

export const MagicLinkRequestSchema = z
  .object({
    email: EmailSchema,
    next: AppNextPathSchema.optional()
  })
  .strict();
export type MagicLinkRequest = z.infer<typeof MagicLinkRequestSchema>;

export const PasswordResetRequestSchema = z
  .object({
    email: EmailSchema,
    next: AppNextPathSchema.optional()
  })
  .strict();
export type PasswordResetRequest = z.infer<typeof PasswordResetRequestSchema>;

export const PasswordResetConfirmSchema = z
  .object({
    token: z.string().min(16).max(256),
    password: z.string().min(8).max(128)
  })
  .strict();
export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirmSchema>;

export const CheckoutRequestSchema = z
  .object({
    plan: PaidPlanKeySchema,
    interval: BillingIntervalSchema.default("monthly")
  })
  .strict();
export type CheckoutRequest = z.infer<typeof CheckoutRequestSchema>;

export const CreditCheckoutRequestSchema = z
  .object({
    pack: z.enum(CREDIT_PACK_KEYS)
  })
  .strict();
export type CreditCheckoutRequest = z.infer<typeof CreditCheckoutRequestSchema>;

/** A credit pack the workspace can buy right now (configured in Dodo). */
export interface CreditPackOffer {
  key: (typeof CREDIT_PACK_KEYS)[number];
  name: string;
  credits: number;
  price_usd: number;
  badge: string | null;
}

export interface CreditPacksResponse {
  credit_balance: number;
  packs: CreditPackOffer[];
}

/* ------------------------------------------------------------------ */
/* Response contracts                                                  */
/* ------------------------------------------------------------------ */

export interface HealthResponse {
  ok: boolean;
  d1: boolean;
  r2: boolean;
  browserBinding: boolean;
  dodoConfigured: boolean;
  resendConfigured: boolean;
  version: string;
}

export type WorkspaceRole = "owner" | "admin" | "developer" | "viewer";

export interface WorkspaceMembership {
  id: string;
  name: string;
  slug: string;
  plan: PlanKey;
  role: WorkspaceRole;
}

export interface MeResponse {
  user: UserPublic;
  workspace: WorkspacePublic;
  role?: WorkspaceRole;
  workspaces?: WorkspaceMembership[];
  brand_kit: BrandKit | null;
  usage: UsageSummary;
  limits: PlanDefinition;
}

export interface RegisterResponse {
  user: UserPublic;
  workspace: WorkspacePublic;
  initial_api_key: string;
}

export interface CreateApiKeyResponse {
  api_key: ApiKeyRecord;
  raw_key: string;
}

export interface CheckoutResponse {
  session_id: string;
  checkout_url: string;
}

export interface PortalResponse {
  url: string;
}

export interface FormSubmitResponse {
  url: string;
  format: RenderFormat;
  render_ms: number;
}

export interface CarouselPngSlideResult {
  index: number;
  url: string;
  render_ms: number;
  cached: boolean;
}

export interface CarouselPngResult {
  format: "png";
  slides: CarouselPngSlideResult[];
  credits_used: number;
  credits_remaining: number;
}

export interface BatchItemResult {
  index: number;
  status: RenderStatus;
  id?: string | undefined;
  url?: string | undefined;
  render_ms?: number | undefined;
  cached?: boolean | undefined;
  error?: string | undefined;
}

export interface BatchJobResult {
  job_id: string;
  status: RenderJobStatus;
  total: number;
  completed: number;
  failed: number;
  results: BatchItemResult[];
}

export interface GeneratedTemplateDraft {
  name: string;
  kind: TemplateKind;
  html: string;
  css: string;
  visual_json?: string | null | undefined;
  variables_schema: JsonSchemaObject;
  sample_data: Record<string, unknown>;
  detected: string[];
}

export interface Paginated<T> {
  items: T[];
  next_cursor: string | null;
}

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

export const API_ERROR_CODES = [
  "BAD_REQUEST",
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "PLAN_UPGRADE_REQUIRED",
  "NOT_FOUND",
  "CONFLICT",
  "PAYLOAD_TOO_LARGE",
  "RATE_LIMITED",
  "QUOTA_EXCEEDED",
  "PLAN_LIMIT_REACHED",
  "DAILY_CAPACITY_REACHED",
  "UPSTREAM_RATE_LIMITED",
  "RENDER_FAILED",
  "INVALID_SIGNATURE",
  "INTERNAL_ERROR"
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export const API_ERROR_STATUS: Readonly<Record<ApiErrorCode, number>> = {
  BAD_REQUEST: 400,
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  PLAN_UPGRADE_REQUIRED: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  QUOTA_EXCEEDED: 429,
  PLAN_LIMIT_REACHED: 403,
  DAILY_CAPACITY_REACHED: 503,
  UPSTREAM_RATE_LIMITED: 503,
  RENDER_FAILED: 502,
  INVALID_SIGNATURE: 403,
  INTERNAL_ERROR: 500
};

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}

export function apiError(code: ApiErrorCode, message: string, details?: unknown): ApiErrorBody {
  if (details === undefined) {
    return { error: { code, message } };
  }
  return { error: { code, message, details } };
}
