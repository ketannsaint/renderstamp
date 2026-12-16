/** Pure inline SVG helpers. No script, external URLs, or raw user SVG is accepted. */
const esc = (s: string) => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const CODE39 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%";
const PATTERNS = ["nnnwwnwnn","wnnwnnnnw","nnwwnnnnw","wnwwnnnnn","nnnwwnnnw","wnnwwnnnn","nnwwwnnnn","nnnwnnwnw","wnnwnnwnn","nnwwnnwnn","wnnnnwnnw","nnwnnwnnw","wnwnnwnnn","nnnnwwnnw","wnnnwwnnn","nnwnwwnnn","nnnnnwwnw","wnnnnwwnn","nnwnnwwnn","nnnnwwwnn","wnnnnnnww","nnwnnnnww","wnwnnnnwn","nnnnwnnww","wnnnwnnwn","nnwnwnnwn","nnnnnnwww","wnnnnnwwn","nnwnnnwwn","nnnnwnwwn","wwnnnnnnw","nwwnnnnnw","wwwnnnnnn","nwnnwnnnw","wwnnwnnnn","nwwnwnnnn","nwnnnnwnw","wwnnnnwnn","nwwnnnwnn","nwnwnwnnn","nwnwnnnwn","nwnnnwnwn","nnnwnwnwn","nwnnwnwnn"];
const CODE128_PATTERNS = [
  "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
  "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
  "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
  "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
  "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
  "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
  "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
  "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
  "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
  "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
  "114131","311141","411131","211412","211214","211232","2331112"
];
function code128Svg(raw: unknown): string {
  const value = typeof raw === "string" ? raw : typeof raw === "number" ? String(raw) : "";
  if (!value || value.length > 64) return "";
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || code > 126) return "";
  }
  // Start Code B (104), data values (code - 32), checksum, Stop (106)
  const codes = [104];
  let checksum = 104;
  for (let i = 0; i < value.length; i++) {
    const sym = value.charCodeAt(i) - 32;
    codes.push(sym);
    checksum += sym * (i + 1);
  }
  codes.push(checksum % 103, 106);
  const bars: Array<{ x: number; w: number }> = [];
  let x = 12;
  for (const code of codes) {
    const pattern = CODE128_PATTERNS[code];
    if (!pattern) return "";
    for (let j = 0; j < pattern.length; j++) {
      const w = Number(pattern[j]);
      if (j % 2 === 0) bars.push({ x, w });
      x += w;
    }
  }
  const totalWidth = x + 12;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="80" viewBox="0 0 ${totalWidth} 80" role="img" aria-label="Barcode ${esc(value)}"><rect width="100%" height="100%" fill="#fff"/>${bars.map((b) => `<rect x="${b.x}" y="6" width="${b.w}" height="57" fill="#111"/>`).join("")}<text x="${totalWidth / 2}" y="76" font-size="11" text-anchor="middle" fill="#111">${esc(value)}</text></svg>`;
}
/** Code39 (uppercase ASCII) and Code128B (full printable ASCII). Reject unsupported symbologies. */
export function barcodeSvg(raw: unknown, symbology: unknown = "code39"): string {
  if (symbology === "code128") return code128Svg(raw);
  if (symbology !== "code39") return "";
  const value = typeof raw === "string" ? raw.toUpperCase() : typeof raw === "number" ? String(raw) : "";
  if (!value || value.length > 48 || [...value].some(c=>!CODE39.includes(c))) return "";
  const encoded = `*${value}*`;
  const widths: number[] = []; const bars: Array<{x:number;w:number}> = []; let x=12;
  for (const char of encoded) {
    const i = CODE39.indexOf(char);
    const pattern = char === "*" ? "nwnnwnwnn" : PATTERNS[i];
    if (!pattern) return "";
    for (let j=0;j<9;j++) { const w=pattern[j]==="w"?3:1; widths.push(w); if(j%2===0) bars.push({x,w}); x+=w; }
    x+=2;
  }
  void widths;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${x+12}" height="80" viewBox="0 0 ${x+12} 80" role="img" aria-label="Barcode ${esc(value)}"><rect width="100%" height="100%" fill="#fff"/>${bars.map(b=>`<rect x="${b.x}" y="6" width="${b.w}" height="57" fill="#111"/>`).join("")}<text x="${(x+12)/2}" y="76" font-size="11" text-anchor="middle" fill="#111">${esc(value)}</text></svg>`;
}
const CHART_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const CHART_DEFAULT_COLOR = "#c2410c";
const CHART_MAX_POINTS = 16;
const CHART_MAX_VALUE = 1_000_000_000;

interface ChartPoint {
  label: string;
  value: number;
}

function chartNumber(raw: unknown): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw === "string" && raw.trim().length > 0) {
    const parsed = Number(raw.replace(/,/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** Accepts [1, 2, 3], ["1", "2"] and [{ label, value }] (also `name`/`x` and `y`/`count`). */
function chartPoints(raw: unknown): ChartPoint[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > CHART_MAX_POINTS) return null;
  const points: ChartPoint[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item: unknown = raw[i];
    let label = "";
    let value: number | null;
    if (item !== null && typeof item === "object" && !Array.isArray(item)) {
      const record = item as Record<string, unknown>;
      const rawLabel = record["label"] ?? record["name"] ?? record["x"];
      label = typeof rawLabel === "string" || typeof rawLabel === "number" ? String(rawLabel) : "";
      value = chartNumber(record["value"] ?? record["y"] ?? record["count"]);
    } else {
      value = chartNumber(item);
    }
    if (value === null || value < 0 || value > CHART_MAX_VALUE) return null;
    points.push({ label, value });
  }
  return points;
}

function chartCompact(value: number): string {
  if (value >= 1_000_000_000) return `${+(value / 1_000_000_000).toFixed(1)}B`;
  if (value >= 1_000_000) return `${+(value / 1_000_000).toFixed(1)}M`;
  if (value >= 10_000) return `${+(value / 1000).toFixed(0)}k`;
  if (value >= 1000) return `${+(value / 1000).toFixed(1)}k`;
  return String(+value.toFixed(1));
}

/** Rounds the axis maximum up to a clean 1/2/5 x 10^n step so gridlines carry tidy numbers. */
function chartAxisMax(max: number): number {
  if (max <= 0) return 1;
  const magnitude = Math.pow(10, Math.floor(Math.log10(max)));
  const normalized = max / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

/**
 * Bar or line chart as one bounded inline SVG. Numbers only, or { label, value }
 * objects; every coordinate is computed numerically and the colour is validated,
 * so no caller data ever reaches the markup unescaped.
 *
 * Options (all optional): `type` "bar" | "line", `color` "#rgb" | "#rrggbb".
 */
export function barChartSvg(raw: unknown, type: unknown = "bar", color: unknown = undefined): string {
  const points = chartPoints(raw);
  if (points === null) return "";
  const fill = typeof color === "string" && CHART_COLOR.test(color.trim()) ? color.trim() : CHART_DEFAULT_COLOR;
  const kind = typeof type === "string" ? type.trim().toLowerCase() : "bar";
  const font = 'font-family="Inter,Arial,sans-serif"';

  if (kind === "sparkline") {
    const sw = 160;
    const sh = 44;
    const pad = 4;
    const vals = points.map((p) => p.value);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    const coords = vals.map((v, i) => ({
      x: Math.round((pad + (i / Math.max(1, vals.length - 1)) * (sw - pad * 2)) * 100) / 100,
      y: Math.round((sh - pad - ((v - min) / span) * (sh - pad * 2)) * 100) / 100
    }));
    const poly = coords.map((c) => `${c.x},${c.y}`).join(" ");
    const area = `${coords[0]?.x ?? pad},${sh - pad} ${poly} ${coords[coords.length - 1]?.x ?? sw - pad},${sh - pad}`;
    const last = coords[coords.length - 1];
    const dot = last ? `<circle cx="${last.x}" cy="${last.y}" r="2.8" fill="${fill}"/>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${sw}" height="${sh}" viewBox="0 0 ${sw} ${sh}" role="img" aria-label="Sparkline"><polygon points="${area}" fill="${fill}" fill-opacity="0.14"/><polyline fill="none" stroke="${fill}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${poly}"/>${dot}</svg>`;
  }

  if (kind === "donut" || kind === "pie") {
    const palette = [fill, "#0ea5e9", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6", "#64748b"];
    const slicePoints = points.slice(0, 8);
    const total = slicePoints.reduce((sum, p) => sum + Math.max(0, p.value), 0) || 1;
    const w = 440;
    const h = 210;
    const cx = 105;
    const cy = 105;
    const r = 76;
    const inner = kind === "donut" ? 44 : 0;
    let angle = -Math.PI / 2;
    const slices: string[] = [];
    const legend: string[] = [];
    slicePoints.forEach((p, idx) => {
      const val = Math.max(0, p.value);
      const frac = val / total;
      const sweep = frac * Math.PI * 2;
      const sliceColor = palette[idx % palette.length] ?? fill;
      if (sweep > 0.001) {
        if (frac >= 0.9999) {
          slices.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${sliceColor}"/>`);
        } else {
          const x1 = cx + r * Math.cos(angle);
          const y1 = cy + r * Math.sin(angle);
          const x2 = cx + r * Math.cos(angle + sweep);
          const y2 = cy + r * Math.sin(angle + sweep);
          const large = sweep > Math.PI ? 1 : 0;
          slices.push(
            `<path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${sliceColor}" stroke="#fff" stroke-width="1.5"/>`
          );
        }
      }
      angle += sweep;
      const ly = 26 + idx * 22;
      const lbl = (p.label || `Item ${idx + 1}`).slice(0, 18);
      const pctStr = `${Math.round(frac * 100)}%`;
      legend.push(
        `<rect x="212" y="${ly - 9}" width="10" height="10" rx="2" fill="${sliceColor}"/><text x="228" y="${ly}" font-size="11.5" fill="#27272a" ${font}>${esc(lbl)}</text><text x="424" y="${ly}" font-size="11.5" font-weight="600" text-anchor="end" fill="#18181b" ${font}>${esc(pctStr)}</text>`
      );
    });
    const hole = inner > 0 ? `<circle cx="${cx}" cy="${cy}" r="${inner}" fill="#fff"/><text x="${cx}" y="${cy + 4}" font-size="14" font-weight="700" text-anchor="middle" fill="#18181b" ${font}>${esc(chartCompact(total))}</text>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${kind === "donut" ? "Donut" : "Pie"} chart"><rect width="100%" height="100%" fill="#fff"/>${slices.join("")}${hole}${legend.join("")}</svg>`;
  }

  if (kind === "horizontal") {
    const w = 480;
    const rowH = 30;
    const h = 20 + points.length * rowH;
    const axisMax = chartAxisMax(Math.max(...points.map((p) => p.value)));
    const barArea = 250;
    const rows = points.map((p, i) => {
      const y = 14 + i * rowH;
      const bw = Math.max(p.value > 0 ? 3 : 0, Math.round((p.value / axisMax) * barArea * 100) / 100);
      const lbl = (p.label || `#${i + 1}`).slice(0, 18);
      return `<text x="128" y="${y + 15}" font-size="11.5" text-anchor="end" fill="#3f3f46" ${font}>${esc(lbl)}</text><rect x="140" y="${y + 4}" width="${barArea}" height="14" rx="4" fill="#f4f4f5"/><rect x="140" y="${y + 4}" width="${bw}" height="14" rx="4" fill="${fill}"/><text x="${140 + barArea + 10}" y="${y + 15}" font-size="11.5" font-weight="600" fill="#18181b" ${font}>${esc(chartCompact(p.value))}</text>`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Horizontal bar chart"><rect width="100%" height="100%" fill="#fff"/>${rows.join("")}</svg>`;
  }

  const hasLabels = points.some((p) => p.label.length > 0);
  const width = 480;
  const height = hasLabels ? 232 : 208;
  const left = 38;
  const right = 14;
  const top = 18;
  const bottom = hasLabels ? 34 : 14;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const axisMax = chartAxisMax(Math.max(...points.map((p) => p.value)));
  const yOf = (value: number): number => Math.round((top + plotH - (value / axisMax) * plotH) * 100) / 100;

  const grid: string[] = [];
  for (let i = 0; i <= 4; i++) {
    const value = (axisMax / 4) * i;
    const y = yOf(value);
    grid.push(`<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" stroke="${i === 0 ? "#a1a1aa" : "#e4e4e7"}" stroke-width="1"/>`);
    grid.push(`<text x="${left - 6}" y="${y + 3.5}" font-size="10" text-anchor="end" fill="#71717a" ${font}>${esc(chartCompact(value))}</text>`);
  }

  const slot = plotW / points.length;
  const labelEvery = points.length > 10 ? 2 : 1;
  const xLabels = points.map((p, i) => {
    if (!p.label || i % labelEvery !== 0) return "";
    const cx = Math.round((left + slot * i + slot / 2) * 100) / 100;
    const text = p.label.length > 10 ? `${p.label.slice(0, 9)}…` : p.label;
    return `<text x="${cx}" y="${height - 14}" font-size="10.5" text-anchor="middle" fill="#52525b" ${font}>${esc(text)}</text>`;
  }).join("");

  let series: string;
  if (kind === "line") {
    const coords = points.map((p, i) => ({ x: Math.round((left + slot * i + slot / 2) * 100) / 100, y: yOf(p.value), value: p.value }));
    const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");
    const area = `${coords[0]?.x ?? left},${yOf(0)} ${polyline} ${coords[coords.length - 1]?.x ?? left},${yOf(0)}`;
    const dots = coords.map((c) => `<circle cx="${c.x}" cy="${c.y}" r="3.5" fill="#fff" stroke="${fill}" stroke-width="2"/>`).join("");
    const values = points.length <= 8 ? coords.map((c) => `<text x="${c.x}" y="${c.y - 9}" font-size="10.5" font-weight="600" text-anchor="middle" fill="#18181b" ${font}>${esc(chartCompact(c.value))}</text>`).join("") : "";
    series = `<polygon points="${area}" fill="${fill}" fill-opacity="0.10"/><polyline fill="none" stroke="${fill}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${polyline}"/>${dots}${values}`;
  } else {
    const barW = Math.max(2, Math.min(44, slot * 0.58));
    series = points.map((p, i) => {
      const h = Math.max(p.value > 0 ? 1 : 0, Math.round((p.value / axisMax) * plotH * 100) / 100);
      const x = Math.round((left + slot * i + (slot - barW) / 2) * 100) / 100;
      const y = Math.round((top + plotH - h) * 100) / 100;
      const value = points.length <= 12 ? `<text x="${Math.round((x + barW / 2) * 100) / 100}" y="${y - 5}" font-size="10.5" font-weight="600" text-anchor="middle" fill="#18181b" ${font}>${esc(chartCompact(p.value))}</text>` : "";
      return `<rect x="${x}" y="${y}" width="${Math.round(barW * 100) / 100}" height="${h}" rx="2.5" fill="${fill}"/>${value}`;
    }).join("");
  }

  const label = kind === "line" ? "Line chart" : "Bar chart";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}"><rect width="100%" height="100%" fill="#fff"/>${grid.join("")}${series}${xLabels}</svg>`;
}
