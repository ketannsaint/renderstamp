/**
 * Official zero-dependency TypeScript/JavaScript SDK for RenderStamp.
 * Compatible with Node.js 18+, Cloudflare Workers, Deno, Bun, and modern browsers.
 */

export type OutputFormat = "pdf" | "png" | "jpeg" | "webp";
export type ResponseType = "url" | "binary" | "base64";
export type InstantUrlFormat = "png" | "jpg" | "jpeg" | "webp" | "pdf";
export type WaitUntil = "load" | "domcontentloaded" | "networkidle0" | "networkidle2";
export type PageFormat = "a3" | "a4" | "a5" | "letter" | "legal" | "tabloid";

export interface RenderStampOptions {
  /** API key starting with `rc_live_` (or `rc_test_`). */
  apiKey: string;
  /** Override base URL (defaults to `https://renderstamp.com`). */
  baseUrl?: string;
  /** Per-attempt HTTP timeout in milliseconds (defaults to `30000`). */
  timeoutMs?: number;
  /** Automatic retries on 429 or 5xx responses (defaults to `2`). */
  maxRetries?: number;
  /** Custom fetch implementation (defaults to `globalThis.fetch`). */
  fetch?: typeof globalThis.fetch;
}

export interface PdfMargin {
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
}

export interface RenderOptions {
  width?: number;
  height?: number;
  scale?: 1 | 2;
  quality?: number;
  page_format?: PageFormat;
  landscape?: boolean;
  margin?: PdfMargin;
  print_background?: boolean;
  omit_background?: boolean;
  full_page?: boolean;
  display_header_footer?: boolean;
  header_template?: string;
  footer_template?: string;
  timeout_ms?: number;
  wait_until?: WaitUntil;
  filename?: string;
}

export interface RenderTemplateInput {
  template_id: string;
  version?: number;
  brand_kit_id?: string;
  format?: OutputFormat;
  response_type?: ResponseType;
  cache?: boolean;
  zero_retention?: boolean;
  data?: Record<string, unknown>;
  options?: RenderOptions;
}

export interface RenderHtmlInput {
  html: string;
  css?: string;
  format?: OutputFormat;
  response_type?: ResponseType;
  cache?: boolean;
  zero_retention?: boolean;
  brand_kit_id?: string;
  data?: Record<string, unknown>;
  options?: RenderOptions;
}

export interface RenderMarkdownInput {
  markdown: string;
  title?: string;
  theme?: "clean" | "github" | "executive" | "academic";
  format?: "pdf" | "png";
  response_type?: ResponseType;
  cache?: boolean;
  zero_retention?: boolean;
  brand_kit_id?: string;
  options?: RenderOptions;
}

export interface CarouselSlide {
  badge?: string;
  headline: string;
  body?: string;
  points?: string[];
  image_url?: string;
}

export interface RenderCarouselInput {
  slides: CarouselSlide[];
  author_name?: string;
  author_handle?: string;
  format?: "pdf" | "png";
  brand_kit_id?: string;
  response_type?: ResponseType;
  cache?: boolean;
}

export interface RenderUrlInput {
  url: string;
  format?: OutputFormat;
  width?: number;
  height?: number;
  full_page?: boolean;
  wait_until?: WaitUntil;
  cache?: boolean;
}

export interface RenderBatchInput {
  template_id: string;
  version?: number;
  brand_kit_id?: string;
  format?: OutputFormat;
  items: Array<Record<string, unknown>>;
  webhook_url?: string;
  cache?: boolean;
  options?: RenderOptions;
}

export interface RenderSetInput {
  template_id: string;
  brand_kit_id?: string;
  data?: Record<string, unknown>;
  cache?: boolean;
  sizes?: Array<"feed" | "story" | "linkedin" | "og">;
  format?: "png" | "jpeg" | "webp";
}

export interface CreateInstantUrlInput {
  template_id: string;
  version?: number;
  brand_kit_id?: string;
  format?: "png" | "jpeg" | "webp" | "pdf";
  data?: Record<string, unknown>;
  expires_in?: number;
}

export interface RenderResult {
  id: string;
  url?: string;
  base64?: string;
  mime_type?: string;
  format: string;
  size_bytes?: number;
  width?: number | null;
  height?: number | null;
  render_ms?: number;
  browser_ms?: number;
  cached?: boolean;
  zero_retention?: boolean;
  expires_at?: string | null;
  credits_used?: number;
  credits_remaining?: number;
  warnings?: string[];
  /** Populated when `response_type: "binary"` is requested. */
  bytes?: Uint8Array;
}

export interface InstantUrlOptions {
  /** Workspace ID (`ws_...`), required by `/v1/img/:template.:ext`. */
  workspaceId: string;
  /** Signing secret from Workspace Settings / API (`ws.signing_secret`). */
  signingSecret: string;
  /** Base origin (defaults to `https://renderstamp.com`). */
  baseUrl?: string;
  /** Output extension (`png` | `jpg` | `jpeg` | `webp` | `pdf`, defaults to `png`). */
  format?: InstantUrlFormat;
  /** Optional expiration unix timestamp in seconds (`exp` query param). */
  expiresAtUnix?: number;
  /** Optional saved template version (`version` query param). */
  version?: number;
  /** Optional Brand Kit ID (`bk` query param). */
  brandKitId?: string;
}

export interface VerifyWebhookOptions {
  /** Maximum clock skew / replay window in seconds (defaults to `300`, `0` disables). */
  toleranceSeconds?: number;
  /** Override current unix timestamp in seconds (for testing). */
  nowUnixSeconds?: number;
}

export class RenderStampError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string | null;
  readonly details: unknown;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    requestId: string | null = null,
    details: unknown = undefined
  ) {
    super(message);
    this.name = "RenderStampError";
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

const DEFAULT_BASE_URL = "https://renderstamp.com";
const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;
const INSTANT_RESERVED_PARAMS = new Set(["ws", "sig", "exp", "version", "data", "bk"]);
const textEncoder = new TextEncoder();

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, textEncoder.encode(message));
  return Array.from(new Uint8Array(sig), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqualAscii(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retryDelayMs(attempt: number, retryAfterHeader: string | null): number {
  if (retryAfterHeader !== null) {
    const parsed = Number(retryAfterHeader);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return Math.min(parsed * 1000, 15_000);
    }
  }
  const base = Math.min(400 * 2 ** attempt, 4_000);
  const jitter = Math.floor(Math.random() * 150);
  return base + jitter;
}

/**
 * Generates an HMAC-SHA256 signed Instant URL for `/v1/img/:templateId.:ext`.
 * Matches RenderStamp's canonical sorted query-string verification rules
 * (`ws`, `sig`, `exp`, `version`, `bk`, `data`, and simple data params).
 */
export async function signInstantUrl(
  templateId: string,
  params: Record<string, unknown>,
  options: InstantUrlOptions
): Promise<string> {
  if (!templateId.trim()) {
    throw new TypeError("templateId is required");
  }
  if (!options?.workspaceId?.trim()) {
    throw new TypeError("options.workspaceId is required");
  }
  if (!options?.signingSecret) {
    throw new TypeError("options.signingSecret is required");
  }

  const baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
  const ext = options.format ?? "png";
  const search = new URLSearchParams();
  search.set("ws", options.workspaceId.trim());

  if (options.version !== undefined) {
    search.set("version", String(Math.floor(options.version)));
  }
  if (options.brandKitId !== undefined) {
    search.set("bk", options.brandKitId);
  }
  if (options.expiresAtUnix !== undefined) {
    search.set("exp", String(Math.floor(options.expiresAtUnix)));
  }

  const complex: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) {
      continue;
    }
    const isSimple = typeof value === "string" || typeof value === "number" || typeof value === "boolean";
    if (isSimple && !INSTANT_RESERVED_PARAMS.has(key) && /^[A-Za-z0-9_]{1,64}$/.test(key)) {
      search.set(key, String(value));
    } else {
      complex[key] = value;
    }
  }
  if (Object.keys(complex).length > 0) {
    search.set("data", JSON.stringify(complex));
  }

  const pairs: Array<[string, string]> = [];
  search.forEach((value, key) => {
    if (key !== "sig") {
      pairs.push([key, value]);
    }
  });
  pairs.sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) : a[0] < b[0] ? -1 : 1));
  const canonical = pairs
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join("&");

  const message = `GET\n/v1/img/${templateId}.${ext}\n${canonical}`;
  const sig = await hmacSha256Hex(options.signingSecret, message);
  search.set("sig", sig);
  return `${baseUrl}/v1/img/${encodeURIComponent(templateId)}.${ext}?${search.toString()}`;
}

/**
 * Verifies an incoming `X-RenderStamp-Signature` header (`t=<unix>,v1=<hex>`).
 */
export async function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  signingSecret: string,
  options: VerifyWebhookOptions = {}
): Promise<boolean> {
  if (!signatureHeader || !signingSecret) {
    return false;
  }

  let timestamp: string | null = null;
  const signatures: string[] = [];

  for (const part of signatureHeader.split(",")) {
    const eq = part.indexOf("=");
    if (eq <= 0) {
      continue;
    }
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key === "t") {
      timestamp = val;
    } else if (key === "v1" && val.length > 0) {
      signatures.push(val.toLowerCase());
    }
  }

  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || tsNum <= 0) {
    return false;
  }

  const tolerance = options.toleranceSeconds ?? DEFAULT_WEBHOOK_TOLERANCE_SECONDS;
  if (tolerance > 0) {
    const now = options.nowUnixSeconds ?? Math.floor(Date.now() / 1000);
    if (Math.abs(now - tsNum) > tolerance) {
      return false;
    }
  }

  const expected = await hmacSha256Hex(signingSecret, `${timestamp}.${rawBody}`);
  return signatures.some((sig) => timingSafeEqualAscii(sig, expected));
}

export class RenderStamp {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly fetchImpl: typeof globalThis.fetch;

  constructor(options: RenderStampOptions) {
    if (!options?.apiKey || !options.apiKey.trim()) {
      throw new TypeError("RenderStamp requires a non-empty apiKey");
    }
    this.apiKey = options.apiKey.trim();
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxRetries = Math.max(0, options.maxRetries ?? DEFAULT_MAX_RETRIES);
    this.fetchImpl = options.fetch ?? globalThis.fetch;
  }

  /** Renders a saved or built-in template via `POST /v1/render`. */
  render(input: RenderTemplateInput): Promise<RenderResult> {
    return this.post("/v1/render", input);
  }

  /** Renders raw HTML/CSS via `POST /v1/render/html`. */
  renderHtml(input: RenderHtmlInput): Promise<RenderResult> {
    return this.post("/v1/render/html", input);
  }

  /** Renders Markdown via `POST /v1/render/markdown`. */
  renderMarkdown(input: RenderMarkdownInput): Promise<RenderResult> {
    return this.post("/v1/render/markdown", input);
  }

  /** Renders a multi-slide carousel via `POST /v1/render/carousel`. */
  renderCarousel(input: RenderCarouselInput): Promise<RenderResult> {
    return this.post("/v1/render/carousel", input);
  }

  /** Captures a live URL via `POST /v1/render/url`. */
  renderUrl(input: RenderUrlInput): Promise<RenderResult> {
    return this.post("/v1/render/url", input);
  }

  /** Renders one template across feed, story, linkedin and og sizes via `POST /v1/render/set`. */
  renderSet(input: RenderSetInput): Promise<Record<string, unknown>> {
    return this.postJson("/v1/render/set", input);
  }

  /** Queues an async bulk render job via `POST /v1/render/batch/async`. */
  renderBatchAsync(input: RenderBatchInput): Promise<Record<string, unknown>> {
    return this.postJson("/v1/render/batch/async", input);
  }

  /** Fetches the status of an async bulk job via `GET /v1/async-jobs/:id`. */
  getAsyncJob(id: string): Promise<Record<string, unknown>> {
    return this.request("GET", `/v1/async-jobs/${encodeURIComponent(id)}`, undefined, false) as Promise<
      Record<string, unknown>
    >;
  }

  /** Lists built-in and workspace templates via `GET /v1/templates`. */
  listTemplates(): Promise<Record<string, unknown>> {
    return this.request("GET", "/v1/templates", undefined, false) as Promise<Record<string, unknown>>;
  }

  /** Creates a custom template via `POST /v1/templates`. */
  createTemplate(input: Record<string, unknown>): Promise<Record<string, unknown>> {
    return this.postJson("/v1/templates", input);
  }

  /** Fetches current workspace credit usage via `GET /v1/usage`. */
  getUsage(): Promise<Record<string, unknown>> {
    return this.request("GET", "/v1/usage", undefined, false) as Promise<Record<string, unknown>>;
  }

  /** Creates a server-signed Instant URL via `POST /v1/instant-urls`. */
  createInstantUrl(input: CreateInstantUrlInput): Promise<{ url: string; template_id: string; format: string; expires_at: string | null }> {
    return this.postJson("/v1/instant-urls", input) as Promise<{
      url: string;
      template_id: string;
      format: string;
      expires_at: string | null;
    }>;
  }

  /** Submits a synchronous batch render job via `POST /v1/render/batch`. */
  renderBatch(input: RenderBatchInput): Promise<Record<string, unknown>> {
    return this.postJson("/v1/render/batch", input);
  }

  /** Renders a multi-frame WebP/PNG sequence via `POST /v1/render/gif`. */
  renderGif(input: Record<string, unknown>): Promise<Record<string, unknown>> {
    return this.postJson("/v1/render/gif", input);
  }

  /** Merges 2-10 PDFs via `POST /v1/pdf/merge`. */
  mergePdfs(input: { pdfs_base64: string[]; response_type?: "url" | "base64" }): Promise<Record<string, unknown>> {
    return this.postJson("/v1/pdf/merge", input);
  }

  /** Extracts 1-based pages from a PDF via `POST /v1/pdf/split`. */
  splitPdf(input: { pdf_base64: string; pages: number[]; response_type?: "url" | "base64" }): Promise<Record<string, unknown>> {
    return this.postJson("/v1/pdf/split", input);
  }

  /** Stamps a diagonal text watermark across a PDF via `POST /v1/pdf/watermark`. */
  watermarkPdf(input: { pdf_base64: string; text: string; opacity?: number; font_size?: number; response_type?: "url" | "base64" }): Promise<Record<string, unknown>> {
    return this.postJson("/v1/pdf/watermark", input);
  }

  /** Fetches the status of a batch job via `GET /v1/jobs/:jobId`. */
  getJob(jobId: string): Promise<Record<string, unknown>> {
    return this.request("GET", `/v1/jobs/${encodeURIComponent(jobId)}`, undefined, false) as Promise<
      Record<string, unknown>
    >;
  }

  private async post(path: string, body: object): Promise<RenderResult> {
    const payload = body as Record<string, unknown>;
    return (await this.request("POST", path, payload, payload["response_type"] === "binary")) as RenderResult;
  }

  private async postJson(path: string, body: object): Promise<Record<string, unknown>> {
    return (await this.request("POST", path, body as Record<string, unknown>, false)) as Record<string, unknown>;
  }

  private async request(
    method: "GET" | "POST",
    path: string,
    body: Record<string, unknown> | undefined,
    expectBinary: boolean
  ): Promise<RenderResult | Record<string, unknown>> {
    const url = `${this.baseUrl}${path}`;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      let response: Response;
      try {
        response = await this.fetchImpl(url, {
          method,
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            ...(body !== undefined ? { "Content-Type": "application/json" } : {})
          },
          ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
          signal: AbortSignal.timeout(this.timeoutMs)
        });
      } catch (error) {
        if (attempt < this.maxRetries) {
          await sleep(retryDelayMs(attempt, null));
          continue;
        }
        const message = error instanceof Error ? error.message : "Network request failed";
        throw new RenderStampError(message, 0, "NETWORK_ERROR");
      }

      if ((response.status === 429 || response.status >= 500) && attempt < this.maxRetries) {
        const retryAfter = response.headers.get("retry-after");
        await response.body?.cancel();
        await sleep(retryDelayMs(attempt, retryAfter));
        continue;
      }

      const requestId = response.headers.get("x-request-id");

      if (!response.ok) {
        let errorCode = "API_ERROR";
        let errorMessage = `RenderStamp API returned HTTP ${response.status}`;
        let details: unknown = undefined;
        try {
          const parsed = (await response.json()) as {
            error?: { code?: string; message?: string; details?: unknown };
            code?: string;
            message?: string;
          };
          errorCode = parsed.error?.code ?? parsed.code ?? errorCode;
          errorMessage = parsed.error?.message ?? parsed.message ?? errorMessage;
          details = parsed.error?.details;
        } catch {
          // Non-JSON error body; keep status-based message.
        }
        throw new RenderStampError(errorMessage, response.status, errorCode, requestId, details);
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (expectBinary || !contentType.includes("application/json")) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        return {
          id: response.headers.get("x-render-id") ?? requestId ?? "",
          format: contentType.split("/")[1]?.split(";")[0] ?? "pdf",
          size_bytes: bytes.byteLength,
          cached: response.headers.get("x-cache") === "HIT",
          bytes,
          mime_type: contentType
        };
      }

      return (await response.json()) as RenderResult;
    }

    throw new RenderStampError("Exhausted retries", 0, "RETRY_EXHAUSTED");
  }
}
