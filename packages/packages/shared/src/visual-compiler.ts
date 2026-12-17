/**
 * Structured Visual Canvas Scene (visual_json) -> deterministic HTML + CSS +
 * Handlebars compiler. Every layer compiles cleanly into standard RenderStamp
 * markup so Browser Run, R2 caching, Instant URLs, Hosted Forms, and MCP all
 * work identically without changing the rendering pipeline.
 */

export type VisualLayerType = "text" | "image" | "rect" | "badge" | "qr";

export interface VisualLayer {
  id: string;
  type: VisualLayerType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number | undefined;
  opacity?: number | undefined;
  zIndex?: number | undefined;
  visible?: boolean | undefined;
  locked?: boolean | undefined;
  /** Variable path (e.g. "title", "client.name", "logo_url") bound to {{variableKey}}. */
  variableKey?: string | undefined;
  /** Static fallback text or image URL when variableKey is empty or omitted. */
  text?: string | undefined;
  src?: string | undefined;
  fontSize?: number | undefined;
  fontWeight?: number | undefined;
  fontFamily?: string | undefined;
  lineHeight?: number | undefined;
  textAlign?: "left" | "center" | "right" | undefined;
  color?: string | undefined;
  background?: string | undefined;
  borderColor?: string | undefined;
  borderWidth?: number | undefined;
  borderRadius?: number | undefined;
  padding?: number | undefined;
  objectFit?: "cover" | "contain" | undefined;
}

export interface VisualScene {
  version: 1;
  canvas: {
    width: number;
    height: number;
    background: string;
  };
  layers: VisualLayer[];
}

function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function safeColor(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) return trimmed;
  if (/^\{\{brand\.[a-z_]+\}\}$/.test(trimmed)) return trimmed;
  if (trimmed === "transparent") return trimmed;
  return fallback;
}

function safeVarKey(key: string | undefined): string | null {
  if (!key) return null;
  const clean = key.trim();
  return /^[a-zA-Z_][a-zA-Z0-9_.]{0,63}$/.test(clean) ? clean : null;
}

function pct(part: number, total: number): string {
  if (total <= 0) return "0%";
  return `${Math.round((part / total) * 10000) / 100}%`;
}

export function createStarterVisualScene(width = 1200, height = 630): VisualScene {
  return {
    version: 1,
    canvas: { width, height, background: "#ffffff" },
    layers: [
      {
        id: "layer_bg_accent",
        type: "rect",
        name: "Top Accent Bar",
        x: 0,
        y: 0,
        width,
        height: Math.max(8, Math.round(height * 0.018)),
        background: "{{brand.accent_color}}",
        borderRadius: 0
      },
      {
        id: "layer_badge",
        type: "badge",
        name: "Eyebrow Badge",
        x: 72,
        y: 68,
        width: 240,
        height: 44,
        variableKey: "eyebrow",
        text: "ANNOUNCEMENT",
        background: "{{brand.accent_color}}",
        color: "#ffffff",
        fontSize: 16,
        fontWeight: 700,
        borderRadius: 999,
        textAlign: "center",
        padding: 10
      },
      {
        id: "layer_title",
        type: "text",
        name: "Headline",
        x: 72,
        y: 146,
        width: Math.max(320, width - 144),
        height: 180,
        variableKey: "title",
        text: "Design visually. Render at edge speed.",
        color: "#0f1115",
        fontSize: Math.round(Math.min(64, width * 0.052)),
        fontWeight: 800,
        lineHeight: 1.1,
        textAlign: "left"
      },
      {
        id: "layer_subtitle",
        type: "text",
        name: "Subtitle",
        x: 72,
        y: 344,
        width: Math.max(320, width - 220),
        height: 100,
        variableKey: "subtitle",
        text: "Edit every layer on the canvas or switch to HTML/CSS anytime.",
        color: "#4b5563",
        fontSize: 26,
        fontWeight: 500,
        lineHeight: 1.4,
        textAlign: "left"
      },
      {
        id: "layer_brand",
        type: "text",
        name: "Brand Footer",
        x: 72,
        y: Math.max(200, height - 96),
        width: 420,
        height: 42,
        variableKey: "brand.name",
        text: "RenderStamp",
        color: "#6b7280",
        fontSize: 20,
        fontWeight: 700,
        textAlign: "left"
      }
    ]
  };
}

export function parseVisualScene(raw: string | null | undefined): VisualScene | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    if (obj["version"] !== 1 || !obj["canvas"] || typeof obj["canvas"] !== "object" || !Array.isArray(obj["layers"])) {
      return null;
    }
    const canvas = obj["canvas"] as Record<string, unknown>;
    const width = Number(canvas["width"]);
    const height = Number(canvas["height"]);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 100 || height < 100) return null;
    return {
      version: 1,
      canvas: {
        width: Math.round(width),
        height: Math.round(height),
        background: typeof canvas["background"] === "string" ? canvas["background"] : "#ffffff"
      },
      layers: obj["layers"] as VisualLayer[]
    };
  } catch {
    return null;
  }
}

export function compileVisualSceneToHtmlCss(scene: VisualScene): { html: string; css: string } {
  const W = Math.max(100, Math.round(scene.canvas.width));
  const H = Math.max(100, Math.round(scene.canvas.height));
  const bg = safeColor(scene.canvas.background, "#ffffff");

  const sorted = scene.layers
    .filter((layer) => layer.visible !== false)
    .map((layer, idx) => ({ layer, idx }))
    .sort((a, b) => (a.layer.zIndex ?? a.idx) - (b.layer.zIndex ?? b.idx));

  const htmlLines: string[] = ['<div class="rc-scene">'];
  const cssLines: string[] = [
    "* { box-sizing: border-box; }",
    `html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: ${bg}; font-family: {{brand.font_stack}}; }`,
    `.rc-scene { position: relative; width: 100%; height: 100%; overflow: hidden; background: ${bg}; }`,
    ".rc-layer { position: absolute; overflow: hidden; }",
    ".rc-layer-text { white-space: pre-wrap; word-break: break-word; }",
    ".rc-layer-badge { display: flex; align-items: center; justify-content: center; }",
    ".rc-layer-image img { width: 100%; height: 100%; display: block; }",
    ".rc-layer-qr svg { width: 100%; height: 100%; display: block; }"
  ];

  const safeAlign = (value: string | undefined, fallback: "left" | "center" | "right"): string =>
    value === "left" || value === "center" || value === "right" ? value : fallback;
  const safeFallbackText = (value: string): string =>
    escapeText(value).replace(/\{\{/g, "&#123;&#123;").replace(/\}\}/g, "&#125;&#125;");
  const safeSrc = (value: string | undefined): string => {
    const trimmed = (value ?? "").trim();
    if (!trimmed) return "";
    if (
      /^https:\/\//i.test(trimmed) ||
      /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\//i.test(trimmed) ||
      /^data:image\/(?:png|jpeg|webp);base64,/i.test(trimmed) ||
      trimmed.startsWith("/r/asset/")
    ) {
      return escapeText(trimmed);
    }
    return "";
  };

  for (const { layer, idx } of sorted) {
    const cls = `rc-l-${idx}`;
    const varKey = safeVarKey(layer.variableKey);
    const opacity = layer.opacity !== undefined && Number.isFinite(layer.opacity) ? Math.max(0, Math.min(1, layer.opacity)) : 1;
    const rotate = layer.rotation && Number.isFinite(layer.rotation) ? ` transform: rotate(${Math.round(layer.rotation * 100) / 100}deg);` : "";
    const radius = layer.borderRadius !== undefined && Number.isFinite(layer.borderRadius) ? ` border-radius: ${Math.max(0, Math.round(layer.borderRadius))}px;` : "";
    const border =
      layer.borderWidth && Number.isFinite(layer.borderWidth) && layer.borderWidth > 0
        ? ` border: ${Math.round(layer.borderWidth)}px solid ${safeColor(layer.borderColor, "#e5e7eb")};`
        : "";
    const zIndex = layer.zIndex !== undefined && Number.isFinite(layer.zIndex) ? Math.max(0, Math.min(1000, Math.round(layer.zIndex))) : idx + 1;
    const basePos =
      `left: ${pct(layer.x, W)}; top: ${pct(layer.y, H)}; width: ${pct(layer.width, W)}; height: ${pct(layer.height, H)};` +
      ` opacity: ${opacity}; z-index: ${zIndex};${rotate}${radius}${border}`;

    if (layer.type === "rect") {
      const fill = safeColor(layer.background, "#f4f4f5");
      cssLines.push(`.${cls} { ${basePos} background: ${fill}; }`);
      htmlLines.push(`  <div class="rc-layer ${cls}"></div>`);
    } else if (layer.type === "badge") {
      const fill = safeColor(layer.background, "{{brand.accent_color}}");
      const fg = safeColor(layer.color, "#ffffff");
      const fs = Math.max(10, Math.round(layer.fontSize ?? 16));
      const fw = Math.round(layer.fontWeight ?? 700);
      const pad = Math.max(0, Math.round(layer.padding ?? 8));
      const align = safeAlign(layer.textAlign, "center");
      cssLines.push(`.${cls} { ${basePos} background: ${fill}; color: ${fg}; font-size: ${fs}px; font-weight: ${fw}; padding: 0 ${pad}px; text-align: ${align}; }`);
      const fallback = safeFallbackText(layer.text ?? "Badge");
      const inner = varKey ? `{{#if ${varKey}}}{{${varKey}}}{{else}}${fallback}{{/if}}` : fallback;
      htmlLines.push(`  <div class="rc-layer rc-layer-badge ${cls}">${inner}</div>`);
    } else if (layer.type === "text") {
      const fg = safeColor(layer.color, "#0f1115");
      const fill = layer.background ? ` background: ${safeColor(layer.background, "transparent")};` : "";
      const fs = Math.max(10, Math.round(layer.fontSize ?? 28));
      const fw = Math.round(layer.fontWeight ?? 600);
      const rawLh = layer.lineHeight !== undefined && Number.isFinite(layer.lineHeight) ? layer.lineHeight : 1.25;
      const lh = Math.max(0.8, Math.min(3, Math.round(rawLh * 100) / 100));
      const pad = layer.padding ? ` padding: ${Math.round(layer.padding)}px;` : "";
      const align = safeAlign(layer.textAlign, "left");
      cssLines.push(`.${cls} { ${basePos}${fill}${pad} color: ${fg}; font-size: ${fs}px; font-weight: ${fw}; line-height: ${lh}; text-align: ${align}; }`);
      const fallback = safeFallbackText(layer.text ?? "Text");
      const inner = varKey ? `{{#if ${varKey}}}{{${varKey}}}{{else}}${fallback}{{/if}}` : fallback;
      htmlLines.push(`  <div class="rc-layer rc-layer-text ${cls}">${inner}</div>`);
    } else if (layer.type === "image") {
      const fit = layer.objectFit === "contain" ? "contain" : "cover";
      const fill = safeColor(layer.background, "#f4f4f5");
      cssLines.push(`.${cls} { ${basePos} background: ${fill}; } .${cls} img { object-fit: ${fit}; }`);
      const fallbackSrc = safeSrc(layer.src);
      if (varKey) {
        htmlLines.push(`  <div class="rc-layer rc-layer-image ${cls}">{{#if ${varKey}}}<img src="{{${varKey}}}" alt="">{{else}}${fallbackSrc ? `<img src="${fallbackSrc}" alt="">` : ""}{{/if}}</div>`);
      } else {
        htmlLines.push(`  <div class="rc-layer rc-layer-image ${cls}">${fallbackSrc ? `<img src="${fallbackSrc}" alt="">` : ""}</div>`);
      }
    } else if (layer.type === "qr") {
      const fill = safeColor(layer.background, "#ffffff");
      cssLines.push(`.${cls} { ${basePos} background: ${fill}; padding: 6px; }`);
      const target = varKey ?? "qr_url";
      htmlLines.push(`  <div class="rc-layer rc-layer-qr ${cls}">{{qr ${target}}}</div>`);
    }
  }

  htmlLines.push("</div>");
  return { html: htmlLines.join("\n"), css: cssLines.join("\n") };
}
