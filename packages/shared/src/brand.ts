/**
 * Single-file rebranding for RenderStamp.
 *
 * Change the values in BRAND to rebrand the entire product
 * (static SEO pages, Studio SPA, hosted forms, MCP server card,
 * emails, discovery documents, and legal pages).
 */

export const BRAND = {
  name: "RenderStamp",
  legalName: "RenderStamp",
  domain: "renderstamp.com",
  url: "https://renderstamp.com",
  appPath: "/app",
  tagline: "Programmatic PDFs, images, Markdown reports and carousels from one API.",
  description:
    "RenderStamp turns HTML templates, Markdown and slide outlines into pixel-perfect PDFs, PNGs and LinkedIn carousels via REST API, hosted forms, n8n and a remote MCP server for AI agents.",
  supportEmail: "support@renderstamp.com",
  noReplyEmail: "noreply@renderstamp.com",
  social: {
    xHandle: "",
    xUrl: "",
    githubUrl: "https://github.com/ketannsaint/renderstamp",
    linkedinUrl: ""
  },
  themeColor: "#111113",
  version: "2.1.0",
  mcp: {
    serverName: "renderstamp-mcp",
    serverVersion: "2.1.0",
    endpointPath: "/mcp"
  },
  apiKeyPrefix: "rc_live_",
  poweredByText: "Powered by RenderStamp",
  previewRibbonText: "Preview — renderstamp.com",
  n8nPackageName: "n8n-nodes-renderstamp"
} as const;

export type Brand = typeof BRAND;

/**
 * Returns an absolute URL on the canonical brand domain.
 */
export function brandUrl(path: string = "/"): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${BRAND.url}${normalized}`;
}

/**
 * Resolves the runtime base URL (e.g. env.APP_URL) and falls back to the
 * canonical brand URL. Trailing slashes are removed.
 */
export function resolveBaseUrl(appUrl?: string | null | undefined): string {
  if (appUrl === undefined || appUrl === null) {
    return BRAND.url;
  }
  const trimmed = appUrl.trim();
  if (trimmed.length === 0) {
    return BRAND.url;
  }
  return trimmed.replace(/\/+$/, "");
}

/**
 * Builds the "Powered by RenderStamp" backlink with UTM attribution.
 */
export function poweredByUrl(source: string): string {
  const url = new URL(BRAND.url);
  url.searchParams.set("utm_source", source);
  url.searchParams.set("utm_medium", "powered_by");
  url.searchParams.set("utm_campaign", "viral_loop");
  return url.toString();
}

/**
 * Explicit Google Fonts allowlist. Brand Kit font_family values are
 * validated against this list to prevent CSS injection.
 */
export const ALLOWED_FONT_FAMILIES = [
  "Inter",
  "Plus Jakarta Sans",
  "Playfair Display",
  "JetBrains Mono",
  "Roboto",
  "Open Sans",
  "Lato",
  "Montserrat",
  "Poppins",
  "Source Sans 3",
  "Merriweather",
  "Lora",
  "DM Sans",
  "Manrope",
  "Space Grotesk",
  "IBM Plex Sans",
  "IBM Plex Serif",
  "Nunito",
  "Work Sans",
  "Outfit"
] as const;

export type AllowedFontFamily = (typeof ALLOWED_FONT_FAMILIES)[number];

export const CUSTOM_FONT_FAMILY_REGEX = /^[a-zA-Z0-9 -]{2,48}$/;

export function isAllowedFontFamily(value: string): value is AllowedFontFamily {
  return (ALLOWED_FONT_FAMILIES as readonly string[]).includes(value);
}

export function isValidCustomFontFamily(value: string): boolean {
  return CUSTOM_FONT_FAMILY_REGEX.test(value);
}

/**
 * Weights that are guaranteed to exist for each family on Google Fonts CSS2.
 * Requesting an unavailable weight makes the CSS2 endpoint return HTTP 400.
 */
const FONT_WEIGHTS: Readonly<Record<AllowedFontFamily, string>> = {
  "Inter": "400;500;600;700;800",
  "Plus Jakarta Sans": "400;500;600;700;800",
  "Playfair Display": "400;500;600;700;800",
  "JetBrains Mono": "400;500;600;700;800",
  "Roboto": "400;500;700",
  "Open Sans": "400;500;600;700;800",
  "Lato": "400;700;900",
  "Montserrat": "400;500;600;700;800",
  "Poppins": "400;500;600;700;800",
  "Source Sans 3": "400;500;600;700;800",
  "Merriweather": "400;700",
  "Lora": "400;500;600;700",
  "DM Sans": "400;500;600;700;800",
  "Manrope": "400;500;600;700;800",
  "Space Grotesk": "400;500;600;700",
  "IBM Plex Sans": "400;500;600;700",
  "IBM Plex Serif": "400;500;600;700",
  "Nunito": "400;600;700;800",
  "Work Sans": "400;500;600;700;800",
  "Outfit": "400;500;600;700;800"
};

const SERIF_FONTS: readonly AllowedFontFamily[] = [
  "Playfair Display",
  "Merriweather",
  "Lora",
  "IBM Plex Serif"
];

const MONO_FONTS: readonly AllowedFontFamily[] = ["JetBrains Mono"];

export const SANS_FALLBACK_STACK =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const SERIF_FALLBACK_STACK = 'Georgia, Cambria, "Times New Roman", Times, serif';

export const MONO_FALLBACK_STACK =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';

/**
 * Returns a complete CSS font-family stack with crisp system fallbacks.
 */
export function fontStack(family: AllowedFontFamily): string {
  let fallback = SANS_FALLBACK_STACK;
  if (MONO_FONTS.includes(family)) {
    fallback = MONO_FALLBACK_STACK;
  } else if (SERIF_FONTS.includes(family)) {
    fallback = SERIF_FALLBACK_STACK;
  }
  return `"${family}", ${fallback}`;
}

/**
 * Returns a safe font stack for any string, falling back to Inter when the
 * value is neither on the allowlist nor a valid custom font family.
 */
export function safeFontStack(value: string | null | undefined): string {
  if (typeof value === "string") {
    if (isAllowedFontFamily(value)) {
      return fontStack(value);
    }
    if (isValidCustomFontFamily(value)) {
      return `"${value}", ${SANS_FALLBACK_STACK}`;
    }
  }
  return fontStack("Inter");
}

/**
 * Builds a Google Fonts CSS2 stylesheet URL for the given allowlisted families.
 */
export function googleFontsHref(families: readonly AllowedFontFamily[]): string {
  const unique: AllowedFontFamily[] = [];
  for (const family of families) {
    if (!unique.includes(family)) {
      unique.push(family);
    }
  }
  if (unique.length === 0) {
    unique.push("Inter");
  }
  const params = unique
    .map((family) => `family=${family.replace(/ /g, "+")}:wght@${FONT_WEIGHTS[family]}`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${params}&display=swap`;
}

/**
 * Returns the complete <link> markup (preconnect + stylesheet) for the given
 * allowlisted families, using crossorigin="anonymous" for canvas-safe exports.
 */
export function googleFontsLinkTags(families: readonly AllowedFontFamily[]): string {
  const href = googleFontsHref(families);
  return [
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous">',
    `<link rel="stylesheet" href="${href}" crossorigin="anonymous">`
  ].join("\n");
}

/**
 * Default Brand Kit values (mirror the SQL column defaults in 0001_initial.sql).
 */
export const DEFAULT_BRAND_KIT_VALUES = {
  name: "Default Brand Kit",
  logo_url: "",
  primary_color: "#111113",
  accent_color: "#d9480f",
  text_color: "#18181b",
  font_family: "Inter",
  footer_text: ""
} as const satisfies {
  name: string;
  logo_url: string;
  primary_color: string;
  accent_color: string;
  text_color: string;
  font_family: AllowedFontFamily;
  footer_text: string;
};