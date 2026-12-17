/**
 * HTML / CSS / URL sanitization for untrusted templates and render payloads.
 *
 * Design goals:
 * - Pure string processing (no DOM), so it behaves identically in Workers,
 *   browsers and Node.
 * - Allowlist-oriented: dangerous elements are removed together with their
 *   content, every attribute is re-validated, and every resource URL must be
 *   https:// on a public host (or an inline data:image URI).
 * - Defense in depth: BROWSER_REJECT_PATTERNS is passed to Browser Run so
 *   Chromium itself refuses private-network requests.
 */

import { DATA_IMAGE_URI_REGEX, HEX_COLOR_REGEX, MAX_ASSET_URL_LENGTH } from "./constants.js";

/* ------------------------------------------------------------------ */
/* Escaping                                                            */
/* ------------------------------------------------------------------ */

const HTML_ESCAPE_REGEX = /[&<>"']/g;
const HTML_ESCAPE_MAP: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};

/**
 * Escapes & < > " ' for safe interpolation into HTML text and quoted attributes.
 * null/undefined become an empty string.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  const text = typeof value === "string" ? value : String(value);
  return text.replace(HTML_ESCAPE_REGEX, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

/**
 * Escapes a value for use inside a double-quoted CSS string, e.g. content: "...".
 * Also neutralizes "<" so a value can never terminate a <style> element.
 */
export function escapeCssString(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  const text = typeof value === "string" ? value : String(value);
  let result = "";
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === "\\") {
      result += "\\\\";
    } else if (ch === '"') {
      result += '\\"';
    } else if (ch === "<") {
      result += "\\3C ";
    } else if (ch === ">") {
      result += "\\3E ";
    } else if (ch === "\n") {
      result += "\\A ";
    } else if (code < 0x20 || code === 0x7f) {
      continue;
    } else {
      result += ch;
    }
  }
  return result;
}

/**
 * Makes an arbitrary value safe for interpolation into a CSS declaration value
 * (outside strings). Structural characters that could open new rules,
 * at-rules, comments or close the <style> element are removed.
 */
export function escapeCssValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  const text = typeof value === "string" ? value : String(value);
  return text
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\/\*/g, "")
    .replace(/\*\//g, "")
    .replace(/[<>{};\\@]/g, "")
    .replace(/\b(?:expression|javascript|vbscript)\s*[:(]/gi, "")
    .replace(/url\s*\(/gi, "")
    .trim();
}

/* ------------------------------------------------------------------ */
/* Colors                                                              */
/* ------------------------------------------------------------------ */

/** True when the value is a strict 6-digit hex color such as #4f46e5. */
export function isSafeHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_REGEX.test(value);
}

/** Returns the value when it is a strict hex color, otherwise the fallback. */
export function safeHexColor(value: unknown, fallback: string): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (HEX_COLOR_REGEX.test(trimmed)) {
      return trimmed.toLowerCase();
    }
  }
  return fallback;
}

/* ------------------------------------------------------------------ */
/* URL validation (SSRF protection)                                    */
/* ------------------------------------------------------------------ */

export type UrlRejectionReason =
  | "empty"
  | "too_long"
  | "invalid"
  | "scheme"
  | "credentials"
  | "private_host"
  | "data_type";

export type UrlValidationResult =
  | { ok: true; url: string; kind: "https" | "data" }
  | { ok: false; reason: UrlRejectionReason; message: string };

export interface ValidateUrlOptions {
  /** Allow inline data:image/(png|jpeg|webp|svg+xml) URIs (default true). */
  allowDataImages?: boolean | undefined;
  /** Maximum accepted https:// URL length (default 2048). */
  maxUrlLength?: number | undefined;
  /** Maximum accepted data: URI length (default 262144). */
  maxDataUriLength?: number | undefined;
}

const BLOCKED_HOSTNAMES: ReadonlySet<string> = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "broadcasthost"
]);

const BLOCKED_HOST_SUFFIXES: readonly string[] = [
  ".localhost",
  ".local",
  ".localdomain",
  ".internal",
  ".intranet",
  ".lan",
  ".home.arpa",
  ".in-addr.arpa",
  ".ip6.arpa"
];

function reject(reason: UrlRejectionReason, message: string): UrlValidationResult {
  return { ok: false, reason, message };
}

function parseIPv4(host: string): [number, number, number, number] | null {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (match === null) {
    return null;
  }
  const octets = [match[1], match[2], match[3], match[4]].map((part) => Number.parseInt(part ?? "", 10));
  if (octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
    return null;
  }
  return [octets[0] ?? 0, octets[1] ?? 0, octets[2] ?? 0, octets[3] ?? 0];
}

/**
 * True for loopback, private, link-local, CGNAT, multicast, documentation,
 * benchmarking and reserved IPv4 ranges.
 */
export function isPrivateOrReservedIPv4(a: number, b: number, c: number, d: number): boolean {
  void d;
  if (a === 0 || a === 10 || a === 127) {
    return true;
  }
  if (a === 100 && b >= 64 && b <= 127) {
    return true;
  }
  if (a === 169 && b === 254) {
    return true;
  }
  if (a === 172 && b >= 16 && b <= 31) {
    return true;
  }
  if (a === 192 && b === 0 && (c === 0 || c === 2)) {
    return true;
  }
  if (a === 192 && b === 88 && c === 99) {
    return true;
  }
  if (a === 192 && b === 168) {
    return true;
  }
  if (a === 198 && (b === 18 || b === 19)) {
    return true;
  }
  if (a === 198 && b === 51 && c === 100) {
    return true;
  }
  if (a === 203 && b === 0 && c === 113) {
    return true;
  }
  return a >= 224;
}

function parseIPv6(host: string): number[] | null {
  let text = host.toLowerCase();
  const zoneIndex = text.indexOf("%");
  if (zoneIndex >= 0) {
    text = text.slice(0, zoneIndex);
  }
  if (!/^[0-9a-f:.]+$/.test(text) || !text.includes(":")) {
    return null;
  }

  let tail: number[] = [];
  const lastColon = text.lastIndexOf(":");
  const lastPart = text.slice(lastColon + 1);
  if (lastPart.includes(".")) {
    const v4 = parseIPv4(lastPart);
    if (v4 === null) {
      return null;
    }
    tail = [(v4[0] << 8) | v4[1], (v4[2] << 8) | v4[3]];
    text = `${text.slice(0, lastColon + 1)}0:0`;
  }

  const doubleColon = text.indexOf("::");
  if (doubleColon !== text.lastIndexOf("::")) {
    return null;
  }

  const parseGroups = (part: string): number[] | null => {
    if (part.length === 0) {
      return [];
    }
    const groups: number[] = [];
    for (const group of part.split(":")) {
      if (!/^[0-9a-f]{1,4}$/.test(group)) {
        return null;
      }
      groups.push(Number.parseInt(group, 16));
    }
    return groups;
  };

  let groups: number[];
  if (doubleColon >= 0) {
    const head = parseGroups(text.slice(0, doubleColon));
    const rest = parseGroups(text.slice(doubleColon + 2));
    if (head === null || rest === null || head.length + rest.length > 7) {
      return null;
    }
    groups = [...head, ...new Array<number>(8 - head.length - rest.length).fill(0), ...rest];
  } else {
    const all = parseGroups(text);
    if (all === null || all.length !== 8) {
      return null;
    }
    groups = all;
  }

  if (tail.length === 2) {
    groups[6] = tail[0] ?? 0;
    groups[7] = tail[1] ?? 0;
  }
  return groups;
}

function embeddedIPv4IsPrivate(high: number, low: number): boolean {
  return isPrivateOrReservedIPv4((high >>> 8) & 0xff, high & 0xff, (low >>> 8) & 0xff, low & 0xff);
}

/**
 * True for unspecified, loopback, unique-local, link-local, site-local,
 * multicast, documentation, discard, Teredo and IPv4-embedding addresses that
 * map to private IPv4 space.
 */
export function isPrivateOrReservedIPv6(host: string): boolean {
  const g = parseIPv6(host);
  if (g === null) {
    return true;
  }
  const [g0 = 0, g1 = 0, g2 = 0, g3 = 0, g4 = 0, g5 = 0, g6 = 0, g7 = 0] = g;
  const firstSixZero = g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0;

  if (firstSixZero) {
    // ::, ::1 and deprecated IPv4-compatible addresses.
    return true;
  }
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff) {
    return embeddedIPv4IsPrivate(g6, g7);
  }
  if (g0 === 0x64 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
    return embeddedIPv4IsPrivate(g6, g7);
  }
  if (g0 === 0x2002) {
    return embeddedIPv4IsPrivate(g1, g2);
  }
  if ((g0 & 0xfe00) === 0xfc00) {
    return true;
  }
  if ((g0 & 0xffc0) === 0xfe80 || (g0 & 0xffc0) === 0xfec0) {
    return true;
  }
  if ((g0 & 0xff00) === 0xff00) {
    return true;
  }
  if (g0 === 0x2001 && (g1 === 0x0db8 || g1 === 0)) {
    return true;
  }
  if (g0 === 0x0100 && g1 === 0 && g2 === 0 && g3 === 0) {
    return true;
  }
  return false;
}

/**
 * True when the hostname must never be contacted from the renderer.
 * Accepts hostnames as returned by URL#hostname (IPv6 in brackets).
 */
export function isBlockedHostname(hostname: string): boolean {
  let host = hostname.trim().toLowerCase();
  while (host.endsWith(".")) {
    host = host.slice(0, -1);
  }
  if (host.length === 0) {
    return true;
  }
  if (host.startsWith("[") && host.endsWith("]")) {
    return isPrivateOrReservedIPv6(host.slice(1, -1));
  }
  if (host.includes(":")) {
    return isPrivateOrReservedIPv6(host);
  }
  const v4 = parseIPv4(host);
  if (v4 !== null) {
    return isPrivateOrReservedIPv4(v4[0], v4[1], v4[2], v4[3]);
  }
  if (/^[0-9.]+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) {
    return true;
  }
  if (BLOCKED_HOSTNAMES.has(host)) {
    return true;
  }
  if (!host.includes(".")) {
    return true;
  }
  return BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

const DATA_IMAGE_FULL_REGEX = /^data:image\/(?:png|jpeg|webp|svg\+xml)(?:;[a-z0-9.+_-]+=[a-z0-9.+_-]+)*(?:;base64)?,/i;

/**
 * Validates an untrusted URL for server-side rendering.
 *
 * Allows ONLY https:// URLs on public hosts, plus inline
 * data:image/(png|jpeg|webp|svg+xml) URIs when allowDataImages is true.
 */
export function validateExternalUrl(input: unknown, options: ValidateUrlOptions = {}): UrlValidationResult {
  if (typeof input !== "string") {
    return reject("empty", "URL must be a string.");
  }
  const value = input.trim();
  if (value.length === 0) {
    return reject("empty", "URL is empty.");
  }

  const allowData = options.allowDataImages !== false;
  const maxDataLength = options.maxDataUriLength ?? MAX_ASSET_URL_LENGTH;
  const maxUrlLength = options.maxUrlLength ?? 2048;

  if (/^data:/i.test(value)) {
    if (!allowData) {
      return reject("scheme", "Inline data: URIs are not allowed here.");
    }
    if (value.length > maxDataLength) {
      return reject("too_long", `Data URI exceeds ${maxDataLength} characters.`);
    }
    if (!DATA_IMAGE_URI_REGEX.test(value) || !DATA_IMAGE_FULL_REGEX.test(value)) {
      return reject("data_type", "Only data:image/(png|jpeg|webp|svg+xml) URIs are allowed.");
    }
    return { ok: true, url: value, kind: "data" };
  }

  if (value.length > maxUrlLength) {
    return reject("too_long", `URL exceeds ${maxUrlLength} characters.`);
  }
  if (/[\u0000-\u001f\u007f\s\\]/.test(value)) {
    return reject("invalid", "URL contains whitespace, control characters or backslashes.");
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return reject("invalid", "URL is not a valid absolute URL.");
  }

  if (parsed.protocol !== "https:") {
    return reject("scheme", "Only https:// URLs are allowed.");
  }
  if (parsed.username.length > 0 || parsed.password.length > 0) {
    return reject("credentials", "URLs with embedded credentials are not allowed.");
  }
  if (isBlockedHostname(parsed.hostname)) {
    return reject("private_host", "URL host is private, local or reserved.");
  }
  return { ok: true, url: parsed.toString(), kind: "https" };
}

/** Boolean convenience wrapper around validateExternalUrl. */
export function isSafeExternalUrl(input: unknown, options: ValidateUrlOptions = {}): boolean {
  return validateExternalUrl(input, options).ok;
}

/**
 * Validates an outbound webhook URL (https:// public host only, no data: URIs).
 */
export function validateWebhookUrl(input: unknown): UrlValidationResult {
  return validateExternalUrl(input, { allowDataImages: false, maxUrlLength: 2048 });
}

/* ------------------------------------------------------------------ */
/* Browser Run rejectRequestPattern                                    */
/* ------------------------------------------------------------------ */

/**
 * Regex patterns (Browser Run "/pattern/" string syntax) for requests that
 * Chromium must refuse while rendering. Chromium canonicalizes scheme and
 * host to lowercase before matching.
 */
export const BROWSER_REJECT_PATTERNS: readonly string[] = [
  "/^http:\\/\\//",
  "/^(?:file|ftp|ws|wss|gopher|chrome|chrome-extension|view-source|filesystem):/",
  "/^https:\\/\\/(?:[^\\/@]*@)?(?:localhost|[^\\/:]*\\.localhost|[^\\/:]*\\.local|[^\\/:]*\\.localdomain|[^\\/:]*\\.internal|[^\\/:]*\\.intranet|[^\\/:]*\\.lan|[^\\/:]*\\.home\\.arpa)\\.?(?::\\d+)?(?:[\\/?#]|$)/",
  "/^https:\\/\\/(?:[^\\/@]*@)?(?:0|10|127)\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}(?::\\d+)?(?:[\\/?#]|$)/",
  "/^https:\\/\\/(?:[^\\/@]*@)?100\\.(?:6[4-9]|[7-9]\\d|1[01]\\d|12[0-7])\\.\\d{1,3}\\.\\d{1,3}(?::\\d+)?(?:[\\/?#]|$)/",
  "/^https:\\/\\/(?:[^\\/@]*@)?169\\.254\\.\\d{1,3}\\.\\d{1,3}(?::\\d+)?(?:[\\/?#]|$)/",
  "/^https:\\/\\/(?:[^\\/@]*@)?172\\.(?:1[6-9]|2\\d|3[01])\\.\\d{1,3}\\.\\d{1,3}(?::\\d+)?(?:[\\/?#]|$)/",
  "/^https:\\/\\/(?:[^\\/@]*@)?192\\.168\\.\\d{1,3}\\.\\d{1,3}(?::\\d+)?(?:[\\/?#]|$)/",
  "/^https:\\/\\/(?:[^\\/@]*@)?(?:22[4-9]|2[3-5]\\d)\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}(?::\\d+)?(?:[\\/?#]|$)/",
  "/^https:\\/\\/(?:[^\\/@]*@)?\\[(?:::1?|::ffff:[^\\]]*|f[cd][0-9a-f]{0,2}:[^\\]]*|fe[89ab][0-9a-f]:[^\\]]*|ff[0-9a-f]{2}:[^\\]]*)\\](?::\\d+)?(?:[\\/?#]|$)/"
];

let compiledRejectPatterns: RegExp[] | null = null;

/** Converts a Browser Run "/pattern/flags" string into a RegExp. */
export function browserPatternToRegExp(pattern: string): RegExp {
  const match = /^\/([\s\S]*)\/([a-z]*)$/.exec(pattern);
  if (match === null) {
    return new RegExp(pattern);
  }
  return new RegExp(match[1] ?? "", match[2] ?? "");
}

/** True when Browser Run would reject a request to this URL. */
export function matchesBrowserRejectPattern(url: string): boolean {
  if (compiledRejectPatterns === null) {
    compiledRejectPatterns = BROWSER_REJECT_PATTERNS.map(browserPatternToRegExp);
  }
  return compiledRejectPatterns.some((regex) => regex.test(url));
}

/* ------------------------------------------------------------------ */
/* CSS sanitization                                                    */
/* ------------------------------------------------------------------ */

export interface SanitizeCssOptions {
  /** True when sanitizing a style="" attribute value. */
  inline?: boolean | undefined;
}

const GOOGLE_FONTS_CSS_PREFIX = "https://fonts.googleapis.com/";
const GOOGLE_FONTS_FILE_PREFIX = "https://fonts.gstatic.com/";
const NEUTRAL_CSS_URL = 'url("data:,")';

function decodeCssObfuscation(css: string): string {
  // Decode escapes that resolve to ASCII letters, digits or URL/function
  // punctuation so obfuscated keywords such as "ex\70 ression(" or
  // "j\61vascript:" are caught. Quote and backslash escapes are preserved.
  return css.replace(/\\([0-9a-fA-F]{1,6})[ \t\n\r\f]?|\\([A-Za-z0-9:()\/.\-])/g, (match, hex: string | undefined, plain: string | undefined) => {
    if (hex !== undefined) {
      const code = Number.parseInt(hex, 16);
      if ((code >= 0x30 && code <= 0x39) || (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a) || code === 0x3a || code === 0x28 || code === 0x29 || code === 0x2f || code === 0x2e || code === 0x2d) {
        return String.fromCharCode(code);
      }
      return match;
    }
    if (plain !== undefined && !/[0-9a-fA-F]/.test(plain)) {
      return plain;
    }
    return match;
  });
}

function isSafeCssResourceUrl(raw: string): boolean {
  const value = raw.trim();
  if (value.length === 0) {
    return false;
  }
  if (value.startsWith("#")) {
    return true;
  }
  if (/^data:/i.test(value)) {
    return (
      validateExternalUrl(value).ok ||
      /^data:(?:font\/[a-z0-9.+-]+|application\/(?:x-)?font-[a-z0-9.+-]+|application\/vnd\.ms-fontobject)(?:;[a-z0-9.+_=-]+)*,/i.test(value)
    );
  }
  return validateExternalUrl(value, { allowDataImages: false }).ok;
}

function rewriteCssUrl(raw: string): string {
  return isSafeCssResourceUrl(raw) ? `url("${escapeCssString(raw.trim())}")` : NEUTRAL_CSS_URL;
}

/**
 * Sanitizes a stylesheet or style="" attribute value.
 *
 * - Removes comments, expression(), behavior:, -moz-binding and
 *   javascript:/vbscript: tokens (including escape-obfuscated variants).
 * - Rewrites every url(...) and image-set("...") resource to an https://
 *   public host, a data:image/font URI or a #fragment; anything else becomes
 *   an inert data URL.
 * - Keeps @import only for https://fonts.googleapis.com/ stylesheets.
 * - Neutralizes "<" so the CSS can never close its <style> element.
 */
export function sanitizeCss(css: string, options: SanitizeCssOptions = {}): string {
  if (typeof css !== "string" || css.length === 0) {
    return "";
  }
  let out = css.replace(/\u0000/g, "");
  out = out.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, "");
  out = decodeCssObfuscation(out);

  out = out.replace(/@import\s+(?:url\(\s*)?(["']?)([^"')\s;]*)\1\s*\)?[^;]*;?/gi, (_match, _quote: string, url: string) => {
    if (!options.inline && url.startsWith(GOOGLE_FONTS_CSS_PREFIX) && validateExternalUrl(url, { allowDataImages: false }).ok) {
      return `@import url("${escapeCssString(url)}");`;
    }
    return "";
  });

  out = out.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"']*))\s*\)/gi, (_match, dq: string | undefined, sq: string | undefined, bare: string | undefined) =>
    rewriteCssUrl(dq ?? sq ?? bare ?? "")
  );

  out = out.replace(/((?:-webkit-)?image-set\s*\()([^)]*)\)/gi, (_match, open: string, args: string) => {
    const rewritten = args.replace(/"([^"]*)"|'([^']*)'/g, (_m, dq: string | undefined, sq: string | undefined) => {
      const url = dq ?? sq ?? "";
      return isSafeCssResourceUrl(url) ? `"${escapeCssString(url)}"` : '"data:,"';
    });
    return `${open}${rewritten})`;
  });

  out = out.replace(/expression\s*\(/gi, "x-blocked(");
  out = out.replace(/(?:javascript|vbscript|livescript)\s*:/gi, "blocked:");
  out = out.replace(/-moz-binding\s*:/gi, "x-blocked:");
  out = out.replace(/behavior\s*:/gi, "x-blocked:");
  out = out.replace(/</g, "\\3C ");

  if (options.inline) {
    out = out.replace(/[{}]/g, "");
  }
  return out.trim();
}

/* ------------------------------------------------------------------ */
/* HTML sanitization                                                   */
/* ------------------------------------------------------------------ */

export interface SanitizeHtmlOptions {
  /**
   * Drop resource attributes (src, srcset, poster, background, link href ...)
   * that point to non-https or private hosts (default true).
   */
  blockUnsafeResourceUrls?: boolean | undefined;
  /** Keep <!DOCTYPE html> declarations (default true). */
  allowDoctype?: boolean | undefined;
}

/** Elements removed together with all of their content. */
const DROP_WITH_CONTENT: ReadonlySet<string> = new Set([
  "script",
  "iframe",
  "object",
  "applet",
  "frameset",
  "noscript",
  "noembed",
  "noframes",
  "portal",
  "fencedframe",
  "plaintext",
  "xmp"
]);

/** Void or standalone elements removed (tag only). */
const DROP_TAG_ONLY: ReadonlySet<string> = new Set(["embed", "base", "frame", "param", "keygen", "isindex"]);

const URL_ATTRIBUTES: ReadonlySet<string> = new Set([
  "href",
  "src",
  "action",
  "formaction",
  "xlink:href",
  "poster",
  "background",
  "data",
  "codebase",
  "cite",
  "longdesc",
  "lowsrc",
  "dynsrc",
  "ping",
  "manifest",
  "icon",
  "profile",
  "usemap",
  "itemtype"
]);

const RESOURCE_ATTRIBUTES: ReadonlySet<string> = new Set(["src", "poster", "background", "data", "lowsrc", "dynsrc", "codebase"]);

const SVG_RESOURCE_TAGS: ReadonlySet<string> = new Set(["image", "use", "feimage", "script", "pattern", "filter", "tref", "font-face-uri", "cursor", "mpath"]);

const SVG_ANIMATION_TAGS: ReadonlySet<string> = new Set(["animate", "set", "animatemotion", "animatetransform", "animatecolor", "discard"]);

const DROPPED_ATTRIBUTES: ReadonlySet<string> = new Set(["srcdoc"]);

const SAFE_LINK_RELS: ReadonlySet<string> = new Set(["stylesheet", "preconnect", "dns-prefetch", "preload"]);

const ATTRIBUTE_NAME_REGEX = /^[a-zA-Z_:][-a-zA-Z0-9_:.]*$/;
const TAG_REGEX = /<([a-zA-Z][a-zA-Z0-9:-]*)((?:[^<>"']|"[^"]*"|'[^']*')*)>/y;
const CLOSE_TAG_REGEX = /<\/([a-zA-Z][a-zA-Z0-9:-]*)\s*>/y;
const ATTRIBUTE_REGEX = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  colon: ":",
  tab: "\t",
  newline: "\n",
  lpar: "(",
  rpar: ")",
  sol: "/",
  period: ".",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0"
};

/** Decodes HTML character references for security checks (not for output). */
function decodeEntitiesForCheck(value: string): string {
  return value.replace(/&(?:#(\d{1,8})|#[xX]([0-9a-fA-F]{1,8})|([a-zA-Z]{2,10}));?/g, (match, dec: string | undefined, hex: string | undefined, named: string | undefined) => {
    if (dec !== undefined || hex !== undefined) {
      const code = dec !== undefined ? Number.parseInt(dec, 10) : Number.parseInt(hex ?? "0", 16);
      if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) {
        return "";
      }
      try {
        return String.fromCodePoint(code);
      } catch {
        return "";
      }
    }
    const replacement = named === undefined ? undefined : NAMED_ENTITIES[named.toLowerCase()];
    return replacement ?? match;
  });
}

/** Lowercased URL with entities decoded and control/whitespace characters removed. */
function normalizeUrlForCheck(value: string): string {
  return decodeEntitiesForCheck(value)
    .replace(/[\u0000-\u0020\u007f-\u009f\u00ad\u200b-\u200f\u2028\u2029\ufeff]/g, "")
    .toLowerCase();
}

const DANGEROUS_SCHEME_REGEX = /^(?:javascript|vbscript|livescript|mocha|file|jar|view-source|filesystem|ms-its|mhtml):/;

function hasDangerousScheme(normalized: string): boolean {
  return DANGEROUS_SCHEME_REGEX.test(normalized);
}

function isSafeNavigationUrl(rawValue: string): boolean {
  const normalized = normalizeUrlForCheck(rawValue);
  if (normalized.length === 0 || hasDangerousScheme(normalized)) {
    return false;
  }
  if (normalized.startsWith("data:")) {
    return false;
  }
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(normalized);
  if (scheme === null) {
    return true;
  }
  return ["http", "https", "mailto", "tel", "sms"].includes(scheme[1] ?? "");
}

function isSafeResourceUrl(rawValue: string, blockUnsafe: boolean): boolean {
  const normalized = normalizeUrlForCheck(rawValue);
  if (normalized.length === 0) {
    return true;
  }
  if (hasDangerousScheme(normalized)) {
    return false;
  }
  if (normalized.startsWith("#")) {
    return true;
  }
  if (normalized.startsWith("data:")) {
    return validateExternalUrl(decodeEntitiesForCheck(rawValue).trim()).ok;
  }
  if (normalized.startsWith("blob:")) {
    return false;
  }
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(normalized);
  if (scheme === null && !normalized.startsWith("//")) {
    // Relative URL: resolves against about:blank in the renderer (no network).
    return true;
  }
  if (!blockUnsafe) {
    return scheme === null || scheme[1] === "https" || scheme[1] === "http";
  }
  const absolute = normalized.startsWith("//") ? `https:${decodeEntitiesForCheck(rawValue).trim()}` : decodeEntitiesForCheck(rawValue).trim();
  return validateExternalUrl(absolute, { allowDataImages: false }).ok;
}

function isSafeSrcset(rawValue: string, blockUnsafe: boolean): boolean {
  const source = decodeEntitiesForCheck(rawValue);
  const candidates: string[] = [];
  let start = 0;
  let dataUrlCommaSeen = false;
  for (let index = 0; index < source.length; index++) {
    if (source[index] !== ",") continue;
    const prefix = source.slice(start, index).trim();
    const candidateUrl = prefix.split(/\s+/)[0] ?? "";
    if (candidateUrl.toLowerCase().startsWith("data:") && !dataUrlCommaSeen) {
      dataUrlCommaSeen = true;
      continue;
    }
    candidates.push(source.slice(start, index));
    start = index + 1;
    dataUrlCommaSeen = false;
  }
  candidates.push(source.slice(start));
  for (const candidate of candidates) {
    const url = candidate.trim().split(/\s+/)[0] ?? "";
    if (url.length > 0 && !isSafeResourceUrl(url, blockUnsafe)) {
      return false;
    }
  }
  return true;
}

interface ParsedAttribute {
  name: string;
  value: string | null;
}

function parseAttributes(source: string): ParsedAttribute[] {
  const attributes: ParsedAttribute[] = [];
  ATTRIBUTE_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = ATTRIBUTE_REGEX.exec(source)) !== null) {
    const name = match[1] ?? "";
    const value = match[2] ?? match[3] ?? match[4] ?? null;
    attributes.push({ name, value });
  }
  return attributes;
}

function quoteAttributeValue(value: string): string {
  return value.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function sanitizeLinkTag(attributes: ParsedAttribute[]): string | null {
  let rel = "";
  let href = "";
  for (const attribute of attributes) {
    const name = attribute.name.toLowerCase();
    if (name === "rel") {
      rel = (attribute.value ?? "").toLowerCase();
    } else if (name === "href") {
      href = decodeEntitiesForCheck(attribute.value ?? "").trim();
    }
  }
  const rels = rel.split(/\s+/).filter((token) => token.length > 0);
  if (rels.length === 0 || !rels.every((token) => SAFE_LINK_RELS.has(token))) {
    return null;
  }
  const isFontHost =
    href === "https://fonts.googleapis.com" ||
    href === "https://fonts.gstatic.com" ||
    href.startsWith(GOOGLE_FONTS_CSS_PREFIX) ||
    href.startsWith(GOOGLE_FONTS_FILE_PREFIX);
  if (!isFontHost || !validateExternalUrl(href, { allowDataImages: false }).ok) {
    return null;
  }
  const kept: string[] = [`rel="${escapeHtml(rels.join(" "))}"`, `href="${escapeHtml(href)}"`];
  for (const attribute of attributes) {
    const name = attribute.name.toLowerCase();
    if (name === "crossorigin") {
      kept.push('crossorigin="anonymous"');
    } else if ((name === "as" || name === "type" || name === "media") && attribute.value !== null) {
      kept.push(`${name}="${quoteAttributeValue(attribute.value)}"`);
    }
  }
  return `<link ${kept.join(" ")}>`;
}

function sanitizeOpenTag(tagName: string, attributeSource: string, blockUnsafe: boolean): string | null {
  const lowerTag = tagName.toLowerCase();
  const trimmedSource = attributeSource.replace(/\s+$/, "");
  const selfClosing = trimmedSource.endsWith("/");
  const attributes = parseAttributes(selfClosing ? trimmedSource.slice(0, -1) : trimmedSource);

  if (lowerTag === "link") {
    return sanitizeLinkTag(attributes);
  }

  if (lowerTag === "meta") {
    for (const attribute of attributes) {
      if (attribute.name.toLowerCase() === "http-equiv") {
        const equiv = decodeEntitiesForCheck(attribute.value ?? "").trim().toLowerCase();
        if (equiv === "refresh" || equiv === "set-cookie" || equiv === "content-security-policy" || equiv === "x-dns-prefetch-control") {
          return null;
        }
      }
    }
  }

  if (SVG_ANIMATION_TAGS.has(lowerTag)) {
    for (const attribute of attributes) {
      if (attribute.name.toLowerCase() === "attributename" && /href/i.test(attribute.value ?? "")) {
        return null;
      }
    }
  }

  const kept: string[] = [];
  const seen = new Set<string>();
  for (const attribute of attributes) {
    const name = attribute.name.toLowerCase();
    if (!ATTRIBUTE_NAME_REGEX.test(attribute.name) || seen.has(name)) {
      continue;
    }
    if (name.startsWith("on") || DROPPED_ATTRIBUTES.has(name)) {
      continue;
    }
    const value = attribute.value;
    if (value === null) {
      seen.add(name);
      kept.push(attribute.name);
      continue;
    }

    if (name === "style") {
      const css = sanitizeCss(decodeEntitiesForCheck(value), { inline: true });
      if (css.length > 0) {
        seen.add(name);
        kept.push(`style="${escapeHtml(css)}"`);
      }
      continue;
    }

    if (name === "srcset" || name === "imagesrcset") {
      if (!isSafeSrcset(value, blockUnsafe)) {
        continue;
      }
    } else if (URL_ATTRIBUTES.has(name)) {
      const isResource =
        RESOURCE_ATTRIBUTES.has(name) || ((name === "href" || name === "xlink:href") && SVG_RESOURCE_TAGS.has(lowerTag));
      const safe = isResource ? isSafeResourceUrl(value, blockUnsafe) : isSafeNavigationUrl(value);
      if (!safe) {
        continue;
      }
    } else if (SVG_ANIMATION_TAGS.has(lowerTag) && (name === "values" || name === "to" || name === "from" || name === "by")) {
      if (hasDangerousScheme(normalizeUrlForCheck(value)) || /(?:^|;)\s*(?:javascript|vbscript|data):/i.test(normalizeUrlForCheck(value))) {
        continue;
      }
    } else if (hasDangerousScheme(normalizeUrlForCheck(value)) && (name.endsWith("href") || name.endsWith("src") || name.endsWith("url"))) {
      continue;
    }

    seen.add(name);
    kept.push(`${attribute.name}="${quoteAttributeValue(value)}"`);
  }

  const attributeText = kept.length > 0 ? ` ${kept.join(" ")}` : "";
  return `<${tagName}${attributeText}${selfClosing ? " /" : ""}>`;
}

function findClosingTag(html: string, tagName: string, from: number): { start: number; end: number } | null {
  const regex = new RegExp(`</${tagName}\\s*>`, "gi");
  regex.lastIndex = from;
  const match = regex.exec(html);
  if (match === null) {
    return null;
  }
  return { start: match.index, end: match.index + match[0].length };
}

function sanitizePass(html: string, options: SanitizeHtmlOptions): string {
  const blockUnsafe = options.blockUnsafeResourceUrls !== false;
  const allowDoctype = options.allowDoctype !== false;
  let out = "";
  let pos = 0;
  const length = html.length;

  while (pos < length) {
    const lt = html.indexOf("<", pos);
    if (lt < 0) {
      out += html.slice(pos).replace(/>/g, "&gt;");
      break;
    }
    out += html.slice(pos, lt).replace(/>/g, "&gt;");
    pos = lt;

    if (html.startsWith("<!--", pos)) {
      const end = html.indexOf("-->", pos + 4);
      pos = end < 0 ? length : end + 3;
      continue;
    }
    if (html.startsWith("<!", pos) || html.startsWith("<?", pos)) {
      const end = html.indexOf(">", pos + 2);
      const declaration = end < 0 ? html.slice(pos) : html.slice(pos, end + 1);
      if (allowDoctype && /^<!doctype\s+html\s*>$/i.test(declaration)) {
        out += "<!DOCTYPE html>";
      }
      pos = end < 0 ? length : end + 1;
      continue;
    }
    if (html.startsWith("</", pos)) {
      CLOSE_TAG_REGEX.lastIndex = pos;
      const close = CLOSE_TAG_REGEX.exec(html);
      if (close !== null) {
        const name = (close[1] ?? "").toLowerCase();
        if (!DROP_WITH_CONTENT.has(name) && !DROP_TAG_ONLY.has(name)) {
          out += `</${close[1] ?? ""}>`;
        }
        pos += close[0].length;
        continue;
      }
      out += "&lt;";
      pos += 1;
      continue;
    }

    TAG_REGEX.lastIndex = pos;
    const open = TAG_REGEX.exec(html);
    if (open === null) {
      out += "&lt;";
      pos += 1;
      continue;
    }

    const tagName = open[1] ?? "";
    const lowerTag = tagName.toLowerCase();
    const afterTag = pos + open[0].length;

    if (DROP_WITH_CONTENT.has(lowerTag)) {
      const closing = findClosingTag(html, lowerTag, afterTag);
      pos = closing === null ? length : closing.end;
      continue;
    }
    if (DROP_TAG_ONLY.has(lowerTag)) {
      pos = afterTag;
      continue;
    }

    const sanitizedTag = sanitizeOpenTag(tagName, open[2] ?? "", blockUnsafe);

    if (lowerTag === "style") {
      const closing = findClosingTag(html, "style", afterTag);
      const cssEnd = closing === null ? length : closing.start;
      if (sanitizedTag !== null) {
        out += `${sanitizedTag}${sanitizeCss(html.slice(afterTag, cssEnd))}</style>`;
      }
      pos = closing === null ? length : closing.end;
      continue;
    }

    if (sanitizedTag !== null) {
      out += sanitizedTag;
    }
    pos = afterTag;
  }
  return out;
}

/**
 * Sanitizes untrusted template HTML for server-side rendering.
 *
 * Removes <script>, <iframe>, <object>, <embed>, <base>, refresh/set-cookie
 * <meta>, comments, processing instructions, on* event handlers, srcdoc,
 * javascript:/vbscript:/file: URIs, unsafe resource URLs and non-Google-Fonts
 * <link> tags. Inline styles and <style> blocks are passed through sanitizeCss.
 * Re-runs until stable so split-tag tricks cannot reassemble dangerous markup.
 */
export function sanitizeHtml(html: string, options: SanitizeHtmlOptions = {}): string {
  if (typeof html !== "string" || html.length === 0) {
    return "";
  }
  let current = html.replace(/\u0000/g, "");
  for (let i = 0; i < 4; i++) {
    const next = sanitizePass(current, options);
    if (next === current) {
      return next;
    }
    current = next;
  }
  return current;
}

/**
 * Removes all markup and returns plain text (entities left encoded-safe).
 * Useful for titles, alt text and metadata derived from untrusted HTML.
 */
export function stripHtmlTags(html: string): string {
  if (typeof html !== "string" || html.length === 0) {
    return "";
  }
  return decodeEntitiesForCheck(
    html
      .replace(/<(script|style|iframe|object|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]*>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}
