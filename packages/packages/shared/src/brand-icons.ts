/**
 * Crisp inline SVG icon & brand mark library shared between the static SEO site
 * and the Studio SPA. Zero runtime dependencies, deterministic HTML strings.
 */

export type BrandIconName =
  // UI & Capabilities
  | "menu"
  | "close"
  | "chevronDown"
  | "arrowRight"
  | "check"
  | "verified"
  | "copy"
  | "sparkles"
  | "layers"
  | "resize"
  | "code"
  | "zap"
  | "shield"
  | "form"
  | "palette"
  | "fileText"
  | "image"
  | "globe"
  | "plus"
  | "upload"
  | "lock"
  | "users"
  // Platforms & Formats
  | "instagram"
  | "youtube"
  | "tiktok"
  | "linkedin"
  | "x"
  | "pinterest"
  | "facebook"
  | "reddit"
  | "pdf"
  | "carousel"
  | "og"
  // AI Agents & Vibe-Coding
  | "claude"
  | "cursor"
  | "codex"
  | "chatgpt"
  | "antigravity"
  | "vscode"
  | "windsurf"
  | "lovable"
  | "replit"
  | "warp"
  | "zed"
  | "openclaw"
  | "mcp"
  // Integrations & Design Tools
  | "figma"
  | "canva"
  | "n8n"
  | "make"
  | "zapier"
  | "sheets"
  | "shopify"
  | "stripe"
  | "notion"
  | "airtable"
  | "framer"
  | "buffer"
  | "restApi"
  | "typescript"
  | "python"
  | "nextjs"
  | "go"
  | "laravel";

function svg(body: string, size = 20, viewBox = "0 0 24 24", extra = ""): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${size}" height="${size}" aria-hidden="true"${extra ? ` ${extra}` : ""}>${body}</svg>`;
}

function strokeIcon(body: string, size = 18): string {
  return svg(body, size, "0 0 24 24", 'fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"');
}

function badgeBox(bg: string, inner: string, size = 22): string {
  return svg(`<rect width="24" height="24" rx="6" fill="${bg}"/>${inner}`, size, "0 0 24 24");
}

const ICONS: Readonly<Record<BrandIconName, (size?: number) => string>> = {
  // UI & Capabilities
  menu: (s = 18) => strokeIcon('<path d="M4 7h16M4 12h16M4 17h16"/>', s),
  close: (s = 18) => strokeIcon('<path d="M18 6 6 18M6 6l12 12"/>', s),
  chevronDown: (s = 14) => strokeIcon('<path d="m6 9 6 6 6-6"/>', s),
  arrowRight: (s = 15) => strokeIcon('<path d="M5 12h14m-6-6 6 6-6 6"/>', s),
  check: (s = 15) => strokeIcon('<path d="M20 6 9 17l-5-5"/>', s),
  verified: (s = 16) => svg('<circle cx="12" cy="12" r="10" fill="#2563eb"/><path d="m8.5 12.2 2.3 2.3 4.8-5" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>', s),
  copy: (s = 15) => strokeIcon('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>', s),
  sparkles: (s = 18) => strokeIcon('<path d="m12 3 1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4L12 3Z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z"/>', s),
  layers: (s = 18) => strokeIcon('<path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>', s),
  resize: (s = 18) => strokeIcon('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>', s),
  code: (s = 18) => strokeIcon('<path d="m8 16-4-4 4-4m8 0 4 4-4 4m-5 4 2-16"/>', s),
  zap: (s = 18) => strokeIcon('<path d="M13 2 3 14h8l-1 8 10-12h-8l1-8Z"/>', s),
  shield: (s = 18) => strokeIcon('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9.5 12 1.8 1.8 3.5-3.8"/>', s),
  form: (s = 18) => strokeIcon('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6M7 17h4"/>', s),
  palette: (s = 18) => strokeIcon('<circle cx="13.5" cy="6.5" r=".8" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".8" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".8" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".8" fill="currentColor"/><path d="M12 2a10 10 0 0 0 0 20c1.4 0 2-1 2-2 0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5 0-1.1.9-2 2-2h2.3A4.9 4.9 0 0 0 22 10c0-4.4-4.5-8-10-8Z"/>', s),
  fileText: (s = 18) => strokeIcon('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>', s),
  image: (s = 18) => strokeIcon('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/>', s),
  globe: (s = 18) => strokeIcon('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', s),
  plus: (s = 18) => strokeIcon('<path d="M12 5v14M5 12h14"/>', s),
  upload: (s = 18) => strokeIcon('<path d="M12 16V4m-5 5 5-5 5 5M4 20h16"/>', s),
  lock: (s = 18) => strokeIcon('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', s),
  users: (s = 18) => strokeIcon('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>', s),

  // Platforms & Formats
  instagram: (s = 20) => svg('<defs><linearGradient id="rc-ig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f59e0b"/><stop offset=".5" stop-color="#ec4899"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs><rect width="24" height="24" rx="6" fill="url(#rc-ig)"/><rect x="5.5" y="5.5" width="13" height="13" rx="4" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="3.1" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16.2" cy="7.8" r="1" fill="#fff"/>', s),
  youtube: (s = 20) => badgeBox("#ef4444", '<path d="M9.8 8.6v6.8l6-3.4-6-3.4Z" fill="#fff"/>', s),
  tiktok: (s = 20) => badgeBox("#111113", '<path d="M14.5 6.5c.8 1.2 1.8 1.9 3 2v2.2c-1.1 0-2.1-.4-3-1v4.7a4.2 4.2 0 1 1-4.2-4.2c.3 0 .6 0 .9.1v2.3a1.9 1.9 0 1 0 1.3 1.8V6.5h2Z" fill="#fff"/>', s),
  linkedin: (s = 20) => badgeBox("#0a66c2", '<circle cx="8" cy="8.2" r="1.2" fill="#fff"/><path d="M7 10.8h2V17H7v-6.2Zm4 0h1.9v.9h.1c.4-.7 1.2-1.1 2.1-1.1 1.8 0 2.9 1.1 2.9 3.1V17h-2v-3c0-.9-.4-1.5-1.2-1.5-.8 0-1.3.6-1.3 1.5v3h-2v-6.2Z" fill="#fff"/>', s),
  x: (s = 20) => badgeBox("#111113", '<path d="M6.8 6.5h2.5l3 4 3.4-4h1.6l-4.2 4.9 4.5 6.1h-2.5l-3.3-4.4-3.8 4.4H6.4l4.5-5.2-4.1-5.8Z" fill="#fff"/>', s),
  pinterest: (s = 20) => badgeBox("#e60023", '<path d="M12.2 6c-3.3 0-5.4 2.2-5.4 4.8 0 1.4.6 2.7 1.7 3.2.2.1.3 0 .4-.2l.3-1c0-.1 0-.2-.1-.3-.4-.4-.6-1-.6-1.7 0-1.9 1.4-3.4 3.6-3.4 2 0 3.2 1.2 3.2 2.9 0 2.1-1 3.7-2.4 3.7-.8 0-1.4-.6-1.2-1.4.2-1 .7-2 .7-2.7 0-.6-.3-1.1-1-1.1-.8 0-1.4.8-1.4 1.9 0 .7.2 1.2.2 1.2l-1 4.1c-.3 1.1-.1 2.4 0 2.6.1.1.2.1.3 0 .2-.2 1.1-1.4 1.4-2.4l.4-1.6c.4.7 1.3 1.2 2.2 1.2 2.8 0 4.8-2.5 4.8-5.7C17.4 8.2 15.2 6 12.2 6Z" fill="#fff"/>', s),
  facebook: (s = 20) => badgeBox("#1877f2", '<path d="M13.5 19v-6.2h2l.3-2.4h-2.3V8.9c0-.7.2-1.2 1.2-1.2h1.2V5.6c-.2 0-1-.1-1.9-.1-1.9 0-3.1 1.1-3.1 3.2v1.7H9v2.4h1.9V19h2.6Z" fill="#fff"/>', s),
  reddit: (s = 20) => badgeBox("#ff4500", '<circle cx="12" cy="13" r="4.8" fill="#fff"/><circle cx="10.2" cy="12.8" r=".8" fill="#ff4500"/><circle cx="13.8" cy="12.8" r=".8" fill="#ff4500"/><path d="M10.3 15c.5.5 2.9.5 3.4 0" fill="none" stroke="#ff4500" stroke-width="1.1" stroke-linecap="round"/><path d="M12 8.2 13 5.5l2.5.6" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/><circle cx="16.2" cy="6.2" r="1" fill="#fff"/>', s),
  pdf: (s = 20) => badgeBox("#dc2626", '<path d="M8 6.5h5.5L17 10v7.5H8v-11Z" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M13.5 6.5V10H17" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>', s),
  carousel: (s = 20) => badgeBox("#2563eb", '<rect x="5.5" y="7" width="8.5" height="10" rx="1.5" fill="#fff"/><path d="M16 8.5v7M18.5 9.5v5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>', s),
  og: (s = 20) => badgeBox("#0f172a", '<rect x="5" y="6.5" width="14" height="11" rx="2" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M5 10h14M8.5 13.5h5" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>', s),

  // AI Agents & Vibe Coding
  claude: (s = 20) => svg('<circle cx="12" cy="12" r="10" fill="#fff4ee"/><path d="M12 4.5v15M5.5 8.2l13 7.6M18.5 8.2l-13 7.6M7.2 5.8l9.6 12.4M16.8 5.8 7.2 18.2" stroke="#d97757" stroke-width="1.7" stroke-linecap="round"/>', s),
  cursor: (s = 20) => badgeBox("#111113", '<path d="M12 5.5 18 9v6l-6 3.5L6 15V9l6-3.5Z" fill="none" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/><path d="m12 5.5 6 3.5-6 3.5L6 9l6-3.5Z" fill="#fff" opacity=".85"/>', s),
  codex: (s = 20) => badgeBox("#4f46e5", '<path d="M9 8.5 6 12l3 3.5M15 8.5l3 3.5-3 3.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>', s),
  chatgpt: (s = 20) => badgeBox("#10a37f", '<circle cx="12" cy="12" r="4.8" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M12 5.5v3M12 15.5v3M6.3 8.8l2.6 1.5M15.1 13.7l2.6 1.5M17.7 8.8l-2.6 1.5M8.9 13.7l-2.6 1.5" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>', s),
  antigravity: (s = 20) => svg('<defs><linearGradient id="rc-ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b82f6"/><stop offset=".5" stop-color="#6366f1"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs><rect width="24" height="24" rx="6" fill="#0f172a"/><path d="M7 17.5 12 6l5 11.5-2.6-1.8H9.6L7 17.5Z" fill="url(#rc-ag)"/>', s),
  vscode: (s = 20) => badgeBox("#007acc", '<path d="m15.8 5.8 2.4 1.2v10l-2.4 1.2-6.6-5.2-3 2.3-1.2-.9 2.4-2.4-2.4-2.4 1.2-.9 3 2.3 6.6-5.2Z" fill="#fff"/>', s),
  windsurf: (s = 20) => badgeBox("#09b6a2", '<path d="M5.5 16c2.5-3.5 5-5 7.5-5s3.5 1.5 5.5 1.5M5.5 11.5c2.5-3.5 5-5 7.5-5s3.5 1.5 5.5 1.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>', s),
  lovable: (s = 20) => svg('<defs><linearGradient id="rc-lv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f43f5e"/><stop offset=".5" stop-color="#a855f7"/><stop offset="1" stop-color="#3b82f6"/></linearGradient></defs><rect width="24" height="24" rx="6" fill="url(#rc-lv)"/><path d="M12 17.4s-4.8-3-4.8-6.4a2.8 2.8 0 0 1 4.8-2 2.8 2.8 0 0 1 4.8 2c0 3.4-4.8 6.4-4.8 6.4Z" fill="#fff"/>', s),
  replit: (s = 20) => badgeBox("#f26207", '<rect x="6" y="6" width="5" height="4" rx="1" fill="#fff"/><rect x="11" y="10" width="6" height="4" rx="1" fill="#fff"/><rect x="6" y="14" width="5" height="4" rx="1" fill="#fff"/>', s),
  warp: (s = 20) => badgeBox("#18181b", '<path d="M6 16.5 10.5 7.5h3.2L9.2 16.5H6Zm5.3 0 4.5-9h2.2l-4.5 9h-2.2Z" fill="#fff"/>', s),
  zed: (s = 20) => badgeBox("#084ccf", '<path d="M6.5 7.5h11l-9 9h9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', s),
  openclaw: (s = 20) => badgeBox("#dc2626", '<circle cx="12" cy="12.5" r="4.5" fill="#fff"/><path d="M8 9 6 6.5M16 9l2-2.5M7.5 13H5M19 13h-2.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>', s),
  mcp: (s = 20) => badgeBox("#2563eb", '<circle cx="8" cy="12" r="2" fill="#fff"/><circle cx="16" cy="8" r="2" fill="#fff"/><circle cx="16" cy="16" r="2" fill="#fff"/><path d="M9.8 11.1 14.2 8.9M9.8 12.9l4.4 2.2" stroke="#fff" stroke-width="1.5"/>', s),

  // Integrations & Design Tools
  figma: (s = 20) => svg('<rect width="24" height="24" rx="6" fill="#18181b"/><path d="M9.5 5.5H12v4.3H9.5a2.15 2.15 0 1 1 0-4.3Z" fill="#f24e1e"/><path d="M12 5.5h2.5a2.15 2.15 0 1 1 0 4.3H12V5.5Z" fill="#ff7262"/><path d="M9.5 9.8H12v4.3H9.5a2.15 2.15 0 1 1 0-4.3Z" fill="#a259ff"/><circle cx="14.2" cy="12" r="2.15" fill="#1abcfe"/><path d="M9.5 14.1H12v2.15a2.15 2.15 0 1 1-2.5-2.15Z" fill="#0acf83"/>', s),
  canva: (s = 20) => badgeBox("#00c4cc", '<path d="M15.2 14.6a4.2 4.2 0 1 1 0-5.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>', s),
  n8n: (s = 20) => badgeBox("#ea4b71", '<circle cx="7" cy="12" r="1.8" fill="#fff"/><circle cx="12" cy="8" r="1.8" fill="#fff"/><circle cx="17" cy="12" r="1.8" fill="#fff"/><circle cx="12" cy="16" r="1.8" fill="#fff"/><path d="M8.5 11 10.6 9M13.4 9l2.1 2M8.5 13l2.1 2M13.4 15l2.1-2" stroke="#fff" stroke-width="1.3"/>', s),
  make: (s = 20) => badgeBox("#6d28d9", '<rect x="5.5" y="7" width="3" height="10" rx="1" fill="#fff"/><rect x="10.5" y="7" width="3" height="10" rx="1" fill="#fff" opacity=".85"/><rect x="15.5" y="7" width="3" height="10" rx="1" fill="#fff" opacity=".7"/>', s),
  zapier: (s = 20) => badgeBox("#ff4f00", '<path d="M12 5.5v13M5.5 12h13M7.4 7.4l9.2 9.2M16.6 7.4l-9.2 9.2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', s),
  sheets: (s = 20) => badgeBox("#16a34a", '<rect x="6.5" y="6" width="11" height="12" rx="1.5" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M6.5 10h11M6.5 14h11M11 10v8" stroke="#fff" stroke-width="1.4"/>', s),
  shopify: (s = 20) => badgeBox("#7ab55c", '<path d="M8 9h8l.8 9H7.2L8 9Z" fill="#fff"/><path d="M10 9V7.8a2 2 0 0 1 4 0V9" fill="none" stroke="#fff" stroke-width="1.5"/>', s),
  stripe: (s = 20) => badgeBox("#635bff", '<path d="M14.2 9.8c0-.8-.7-1.2-1.8-1.2-1.5 0-3 .6-3.8 1V7.6c.9-.4 2.4-.8 4-.8 2.6 0 4.3 1.2 4.3 3.4 0 3.7-5 2.9-5 4.4 0 .6.6 1 1.7 1 1.4 0 2.9-.5 3.8-1v2.1c-1 .4-2.4.8-3.9.8-2.7 0-4.4-1.2-4.4-3.4 0-3.9 5.1-3.1 5.1-4.3Z" fill="#fff"/>', s),
  notion: (s = 20) => badgeBox("#111113", '<path d="M7.5 6.5h9v11h-9v-11Z" fill="#fff"/><path d="M9.8 14.8V9.2h1.4l2.4 3.4V9.2h1.2v5.6h-1.3L11 11.2v3.6H9.8Z" fill="#111113"/>', s),
  airtable: (s = 20) => badgeBox("#18bfff", '<path d="M12 6 18 9l-6 3-6-3 6-3Z" fill="#fcb400"/><path d="M6 10.5v5l5.5 2.5v-5L6 10.5Z" fill="#fff"/><path d="M18 10.5v5l-5.5 2.5v-5l5.5-2.5Z" fill="#f82b60"/>', s),
  framer: (s = 20) => badgeBox("#111113", '<path d="M7 6h10v4h-5l5 4H7v-4h5L7 6Zm0 8h5v4l-5-4Z" fill="#fff"/>', s),
  buffer: (s = 20) => badgeBox("#111113", '<path d="m12 6 6 2.7-6 2.7-6-2.7L12 6Zm-6 5.8 6 2.7 6-2.7M6 15l6 2.7 6-2.7" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>', s),
  restApi: (s = 20) => badgeBox("#0f172a", '<path d="M9.5 7.5c-1.1 0-1.5.6-1.5 1.5v1.6c0 .7-.4 1.2-1 1.4.6.2 1 .7 1 1.4V15c0 .9.4 1.5 1.5 1.5M14.5 7.5c1.1 0 1.5.6 1.5 1.5v1.6c0 .7.4 1.2 1 1.4-.6.2-1 .7-1 1.4V15c0 .9-.4 1.5-1.5 1.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>', s),
  typescript: (s = 20) => badgeBox("#3178c6", '<path d="M6.5 10.5h5M9 10.5V17M17 11.2c-.5-.5-1.1-.7-1.8-.7-1 0-1.7.5-1.7 1.2 0 .8.6 1.1 1.7 1.4 1.2.4 2 .8 2 2 0 1.2-1 2-2.4 2-1 0-1.8-.3-2.4-.9" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>', s),
  python: (s = 20) => badgeBox("#3776ab", '<path d="M9 9.5c0-1.6 1-2.5 3-2.5s3 .9 3 2.5v2h-3.5M15 14.5c0 1.6-1 2.5-3 2.5s-3-.9-3-2.5v-2h3.5" fill="none" stroke="#ffd343" stroke-width="1.8" stroke-linecap="round"/>', s),
  nextjs: (s = 20) => badgeBox("#111113", '<circle cx="12" cy="12" r="6.5" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M9.5 15V9l6.5 8M14.5 9v4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>', s),
  go: (s = 20) => badgeBox("#00add8", '<path d="M11 10.5a3 3 0 1 0 0 3h-1.8M15.8 10.5a2 2 0 1 0 0 3 2 2 0 0 0 0-3Z" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>', s),
  laravel: (s = 20) => badgeBox("#ff2d20", '<path d="m6.5 8 3-1.5v5l3-1.5v4.5l4-2v-3l-2-1" fill="none" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>', s)
};

let iconGradSeq = 0;

export function brandIconSvg(name: BrandIconName, size?: number): string {
  const raw = ICONS[name](size);
  if (!raw.includes('id="rc-')) return raw;
  const seq = ++iconGradSeq;
  return raw
    .replace(/id="(rc-(?:ig|ag|lv))"/g, `id="$1-${seq}"`)
    .replace(/url\(#(rc-(?:ig|ag|lv))\)/g, `url(#$1-${seq})`);
}
