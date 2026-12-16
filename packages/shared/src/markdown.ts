/**
 * Zero-dependency Markdown-to-print-HTML engine.
 *
 * Supports ATX and setext headings, paragraphs, hard line breaks, bold,
 * italic, strikethrough, inline code, fenced and indented code blocks,
 * blockquotes (nested), ordered / unordered / task lists (nested), GitHub pipe
 * tables with alignment, horizontal rules, links, autolinks and sanitized
 * https:// / data:image images.
 *
 * Raw HTML inside Markdown is always escaped (never passed through), except
 * for literal <br> tags which become line breaks.
 */

import { BRAND, googleFontsLinkTags, isAllowedFontFamily, type AllowedFontFamily } from "./brand.js";
import { resolveBrandContext, type BrandContext, type BrandKitLike } from "./compiler.js";
import { escapeCssString, escapeHtml, stripHtmlTags, validateExternalUrl } from "./sanitizer.js";
import type { MarkdownTheme, PageFormat } from "./types.js";

/* ------------------------------------------------------------------ */
/* Public API types                                                    */
/* ------------------------------------------------------------------ */

export interface MarkdownToHtmlOptions {
  /** Prefix for generated heading ids (default ""). */
  headingIdPrefix?: string | undefined;
  /** Maximum nesting depth for lists/blockquotes (default 12). */
  maxDepth?: number | undefined;
}

export interface MarkdownPrintOptions extends MarkdownToHtmlOptions {
  title?: string | undefined;
  theme?: MarkdownTheme | undefined;
  brandKit?: BrandKitLike | null | undefined;
  brandFallbackName?: string | null | undefined;
  format?: "pdf" | "png" | undefined;
  pageFormat?: PageFormat | undefined;
  landscape?: boolean | undefined;
  lang?: string | undefined;
  /** Show the brand/title header block on the first page (default true). */
  showHeader?: boolean | undefined;
  /** Show "Page X of Y" in the PDF page margin (default true). */
  showPageNumbers?: boolean | undefined;
  /** Show the Brand Kit logo when available (default true). */
  showLogo?: boolean | undefined;
  /** Adds the public-demo preview ribbon. */
  previewRibbon?: boolean | undefined;
}

export interface MarkdownHeading {
  level: number;
  text: string;
  id: string;
}

export interface MarkdownRenderResult {
  html: string;
  headings: MarkdownHeading[];
  title: string | null;
}

/* ------------------------------------------------------------------ */
/* Inline rendering                                                    */
/* ------------------------------------------------------------------ */

const PLACEHOLDER_START = "\uE000";
const PLACEHOLDER_END = "\uE001";
const PLACEHOLDER_REGEX = /\uE000(\d+)\uE001/g;

class InlineContext {
  readonly fragments: string[] = [];

  hold(html: string): string {
    this.fragments.push(html);
    return `${PLACEHOLDER_START}${this.fragments.length - 1}${PLACEHOLDER_END}`;
  }

  restore(text: string): string {
    let result = text;
    for (let i = 0; i < 8 && PLACEHOLDER_REGEX.test(result); i++) {
      PLACEHOLDER_REGEX.lastIndex = 0;
      result = result.replace(PLACEHOLDER_REGEX, (_match, index: string) => this.fragments[Number(index)] ?? "");
    }
    PLACEHOLDER_REGEX.lastIndex = 0;
    return result;
  }
}

function isSafeLinkHref(href: string): boolean {
  const normalized = href.replace(/[\u0000-\u0020\u007f]/g, "").toLowerCase();
  if (normalized.length === 0) {
    return false;
  }
  if (normalized.startsWith("#") || normalized.startsWith("/") || normalized.startsWith("./") || normalized.startsWith("../")) {
    return true;
  }
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(normalized);
  if (scheme === null) {
    return true;
  }
  return ["https", "http", "mailto", "tel"].includes(scheme[1] ?? "");
}

function decodeBasicEntities(text: string): string {
  return text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function renderInline(source: string, allowLinks: boolean = true): string {
  const ctx = new InlineContext();
  let text = source;

  // Backslash escapes.
  text = text.replace(/\\([\\`*_{}\[\]()#+\-.!|~>])/g, (_match, ch: string) => ctx.hold(escapeHtml(ch)));

  // Code spans.
  text = text.replace(/(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, (_match, _ticks: string, code: string) => {
    const trimmed = code.length > 2 && code.startsWith(" ") && code.endsWith(" ") ? code.slice(1, -1) : code;
    return ctx.hold(`<code>${escapeHtml(trimmed.replace(/\n/g, " "))}</code>`);
  });

  // Autolinks <https://...> and <mailto:...>.
  text = text.replace(/<((?:https?:\/\/|mailto:)[^\s<>]+)>/gi, (match, url: string) => {
    if (!allowLinks || !isSafeLinkHref(url)) {
      return ctx.hold(escapeHtml(match));
    }
    const label = url.replace(/^mailto:/i, "");
    return ctx.hold(`<a href="${escapeHtml(url)}" rel="noopener noreferrer">${escapeHtml(label)}</a>`);
  });

  // Images ![alt](url "title").
  text = text.replace(/!\[([^\]\n]*)\]\(\s*<?((?:[^\s()<>]|\([^\s()<>]*\))+)>?(?:\s+(?:"([^"]*)"|'([^']*)'))?\s*\)/g, (_match, alt: string, url: string, titleDq: string | undefined, titleSq: string | undefined) => {
    const check = validateExternalUrl(url);
    const altText = escapeHtml(alt);
    if (!check.ok) {
      return ctx.hold(altText.length > 0 ? `<span class="md-image-blocked">[${altText}]</span>` : "");
    }
    const title = titleDq ?? titleSq;
    const titleAttr = title !== undefined && title.length > 0 ? ` title="${escapeHtml(title)}"` : "";
    return ctx.hold(`<img src="${escapeHtml(check.url)}" alt="${altText}"${titleAttr} loading="eager" crossorigin="anonymous">`);
  });

  // Links [text](url "title").
  if (allowLinks) {
    text = text.replace(/\[((?:[^\[\]\n]|\[[^\[\]\n]*\])+)\]\(\s*<?((?:[^\s()<>]|\([^\s()<>]*\))+)>?(?:\s+(?:"([^"]*)"|'([^']*)'))?\s*\)/g, (_match, label: string, href: string, titleDq: string | undefined, titleSq: string | undefined) => {
      const inner = renderInline(label, false);
      if (!isSafeLinkHref(href)) {
        return ctx.hold(inner);
      }
      const title = titleDq ?? titleSq;
      const titleAttr = title !== undefined && title.length > 0 ? ` title="${escapeHtml(title)}"` : "";
      const external = /^https?:/i.test(href) ? ' rel="noopener noreferrer"' : "";
      return ctx.hold(`<a href="${escapeHtml(href)}"${titleAttr}${external}>${inner}</a>`);
    });
  }

  // Escape everything else.
  text = escapeHtml(text);

  // Literal <br> tags.
  text = text.replace(/&lt;br\s*\/?&gt;/gi, "<br>");

  // Bold, italic, strikethrough.
  text = text.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^A-Za-z0-9_])__(?=\S)([\s\S]*?\S)__(?![A-Za-z0-9_])/g, "$1<strong>$2</strong>");
  text = text.replace(/(^|[^*])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?!\*)/g, "$1<em>$2</em>");
  text = text.replace(/(^|[^A-Za-z0-9_])_(?=[^\s_])([^_\n]*?[^\s_])_(?![A-Za-z0-9_])/g, "$1<em>$2</em>");
  text = text.replace(/~~(?=\S)([\s\S]*?\S)~~/g, "<del>$1</del>");

  // Bare URLs.
  if (allowLinks) {
    text = text.replace(/(^|[\s(])(https?:\/\/[^\s<"']+[^\s<"'.,;:!?)\]])/g, (_match, lead: string, url: string) => {
      const decoded = decodeBasicEntities(url);
      if (!isSafeLinkHref(decoded)) {
        return `${lead}${url}`;
      }
      return `${lead}<a href="${url}" rel="noopener noreferrer">${url}</a>`;
    });
  }

  // Hard line breaks: two trailing spaces or a trailing backslash.
  text = text.replace(/(?: {2,}|\\)\n/g, "<br>\n");

  return ctx.restore(text);
}

/* ------------------------------------------------------------------ */
/* Block parsing                                                       */
/* ------------------------------------------------------------------ */

type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; lang: string; code: string }
  | { type: "blockquote"; children: Block[] }
  | { type: "list"; ordered: boolean; start: number; tight: boolean; items: ListItem[] }
  | { type: "table"; align: Array<"left" | "center" | "right" | null>; header: string[]; rows: string[][] }
  | { type: "hr" };

interface ListItem {
  task: "checked" | "unchecked" | null;
  children: Block[];
}

const ATX_HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const FENCE_OPEN = /^( {0,3})(`{3,}|~{3,})[ \t]*([^`\s]*)[^`]*$/;
const HR_LINE = /^ {0,3}(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const BLOCKQUOTE_LINE = /^ {0,3}>[ ]?(.*)$/;
const LIST_ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])(?:([ \t]+)(.*)|$)/;
const TABLE_DELIMITER = /^\s*\|?\s*:?-{1,}:?\s*(?:\|\s*:?-{1,}:?\s*)*\|?\s*$/;
const SETEXT_H1 = /^ {0,3}=+[ \t]*$/;
const SETEXT_H2 = /^ {0,3}-+[ \t]*$/;

function isBlank(line: string | undefined): boolean {
  return line === undefined || line.trim().length === 0;
}

function splitTableRow(line: string): string[] {
  let text = line.trim();
  if (text.startsWith("|")) {
    text = text.slice(1);
  }
  if (text.endsWith("|") && !text.endsWith("\\|")) {
    text = text.slice(0, -1);
  }
  const cells: string[] = [];
  let current = "";
  let inCode = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch === "\\" && text.charAt(i + 1) === "|") {
      current += "|";
      i++;
      continue;
    }
    if (ch === "`") {
      let run = 1;
      while (text.charAt(i + run) === "`") {
        run++;
      }
      inCode = inCode === run ? 0 : inCode === 0 ? run : inCode;
      current += text.slice(i, i + run);
      i += run - 1;
      continue;
    }
    if (ch === "|" && inCode === 0) {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

function isTableStart(lines: readonly string[], index: number): boolean {
  const header = lines[index];
  const delimiter = lines[index + 1];
  if (header === undefined || delimiter === undefined) {
    return false;
  }
  if (!header.includes("|") || !TABLE_DELIMITER.test(delimiter) || !delimiter.includes("-")) {
    return false;
  }
  return splitTableRow(header).length === splitTableRow(delimiter).length;
}

function startsBlock(line: string): boolean {
  return (
    ATX_HEADING.test(line) ||
    FENCE_OPEN.test(line) ||
    HR_LINE.test(line) ||
    BLOCKQUOTE_LINE.test(line) ||
    LIST_ITEM.test(line)
  );
}

function leadingSpaces(line: string): number {
  const match = /^ */.exec(line);
  return match === null ? 0 : match[0].length;
}

function parseBlocks(lines: readonly string[], depth: number, maxDepth: number): Block[] {
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (isBlank(line)) {
      i++;
      continue;
    }

    // Fenced code.
    const fence = FENCE_OPEN.exec(line);
    if (fence !== null) {
      const indent = (fence[1] ?? "").length;
      const marker = fence[2] ?? "```";
      const lang = (fence[3] ?? "").replace(/[^A-Za-z0-9_+#.-]/g, "").slice(0, 32);
      const codeLines: string[] = [];
      i++;
      while (i < lines.length) {
        const current = lines[i] ?? "";
        const closing = new RegExp(`^ {0,3}${marker.charAt(0) === "`" ? "`" : "~"}{${marker.length},}[ \\t]*$`);
        if (closing.test(current)) {
          i++;
          break;
        }
        codeLines.push(indent > 0 ? current.replace(new RegExp(`^ {0,${indent}}`), "") : current);
        i++;
      }
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    // ATX heading.
    const heading = ATX_HEADING.exec(line);
    if (heading !== null) {
      blocks.push({ type: "heading", level: (heading[1] ?? "#").length, text: (heading[2] ?? "").trim() });
      i++;
      continue;
    }

    // Horizontal rule.
    if (HR_LINE.test(line)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // Blockquote.
    if (BLOCKQUOTE_LINE.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length) {
        const current = lines[i] ?? "";
        const match = BLOCKQUOTE_LINE.exec(current);
        if (match !== null) {
          quoteLines.push(match[1] ?? "");
          i++;
          continue;
        }
        if (!isBlank(current) && !startsBlock(current) && quoteLines.length > 0 && !isBlank(quoteLines[quoteLines.length - 1])) {
          quoteLines.push(current);
          i++;
          continue;
        }
        break;
      }
      const children = depth < maxDepth ? parseBlocks(quoteLines, depth + 1, maxDepth) : [{ type: "paragraph" as const, text: quoteLines.join("\n") }];
      blocks.push({ type: "blockquote", children });
      continue;
    }

    // Table.
    if (isTableStart(lines, i)) {
      const header = splitTableRow(line);
      const align = splitTableRow(lines[i + 1] ?? "").map((cell): "left" | "center" | "right" | null => {
        const left = cell.startsWith(":");
        const right = cell.endsWith(":");
        if (left && right) {
          return "center";
        }
        if (right) {
          return "right";
        }
        if (left) {
          return "left";
        }
        return null;
      });
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length) {
        const current = lines[i] ?? "";
        if (isBlank(current) || !current.includes("|") || startsBlock(current)) {
          break;
        }
        const cells = splitTableRow(current);
        while (cells.length < header.length) {
          cells.push("");
        }
        rows.push(cells.slice(0, header.length));
        i++;
      }
      blocks.push({ type: "table", align, header, rows });
      continue;
    }

    // List.
    const listMatch = LIST_ITEM.exec(line);
    if (listMatch !== null) {
      const parsed = parseList(lines, i, depth, maxDepth);
      blocks.push(parsed.block);
      i = parsed.next;
      continue;
    }

    // Indented code block.
    if (/^(?: {4}|\t)/.test(line)) {
      const codeLines: string[] = [];
      while (i < lines.length) {
        const current = lines[i] ?? "";
        if (/^(?: {4}|\t)/.test(current)) {
          codeLines.push(current.replace(/^(?: {4}|\t)/, ""));
          i++;
        } else if (isBlank(current) && /^(?: {4}|\t)/.test(lines[i + 1] ?? "")) {
          codeLines.push("");
          i++;
        } else {
          break;
        }
      }
      blocks.push({ type: "code", lang: "", code: codeLines.join("\n") });
      continue;
    }

    // Paragraph (with setext heading detection).
    const paragraphLines: string[] = [line.trim()];
    i++;
    let setextLevel = 0;
    while (i < lines.length) {
      const current = lines[i] ?? "";
      if (isBlank(current)) {
        break;
      }
      if (SETEXT_H1.test(current)) {
        setextLevel = 1;
        i++;
        break;
      }
      if (SETEXT_H2.test(current)) {
        setextLevel = 2;
        i++;
        break;
      }
      if (startsBlock(current) || isTableStart(lines, i)) {
        break;
      }
      paragraphLines.push(current.replace(/^\s+/, "").replace(/\s+$/, (trailing) => (trailing.length >= 2 ? "  " : "")));
      i++;
    }
    const paragraphText = paragraphLines.join("\n");
    if (setextLevel > 0) {
      blocks.push({ type: "heading", level: setextLevel, text: paragraphText.replace(/\n/g, " ") });
    } else {
      blocks.push({ type: "paragraph", text: paragraphText });
    }
  }
  return blocks;
}

function parseList(lines: readonly string[], startIndex: number, depth: number, maxDepth: number): { block: Block; next: number } {
  const first = LIST_ITEM.exec(lines[startIndex] ?? "");
  const firstMarker = first?.[2] ?? "-";
  const ordered = /^\d/.test(firstMarker);
  const delimiter = ordered ? firstMarker.slice(-1) : firstMarker;
  const start = ordered ? Number.parseInt(firstMarker, 10) : 1;

  const items: ListItem[] = [];
  let tight = true;
  let i = startIndex;
  let blankBeforeNext = false;
  let resumeIndex = startIndex;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    const match = LIST_ITEM.exec(line);
    if (match === null) {
      break;
    }
    const marker = match[2] ?? "";
    const isOrdered = /^\d/.test(marker);
    const markerDelimiter = isOrdered ? marker.slice(-1) : marker;
    if (isOrdered !== ordered || markerDelimiter !== delimiter) {
      break;
    }
    if (blankBeforeNext) {
      tight = false;
      blankBeforeNext = false;
    }

    const indent = (match[1] ?? "").length;
    const spacing = (match[3] ?? " ").length;
    const contentIndent = indent + marker.length + (spacing > 4 ? 1 : Math.max(1, spacing));
    const itemLines: string[] = [match[4] ?? ""];
    i++;

    let sawBlank = false;
    while (i < lines.length) {
      const current = lines[i] ?? "";
      if (isBlank(current)) {
        const next = lines[i + 1];
        if (next !== undefined && !isBlank(next) && leadingSpaces(next) >= contentIndent) {
          itemLines.push("");
          sawBlank = true;
          i++;
          continue;
        }
        if (next !== undefined && LIST_ITEM.test(next) && leadingSpaces(next) <= indent) {
          blankBeforeNext = true;
          i++;
        }
        break;
      }
      if (leadingSpaces(current) >= contentIndent) {
        itemLines.push(current.slice(contentIndent));
        i++;
        continue;
      }
      if (LIST_ITEM.test(current) || startsBlock(current)) {
        break;
      }
      if (!isBlank(itemLines[itemLines.length - 1])) {
        itemLines.push(current.trim());
        i++;
        continue;
      }
      break;
    }
    if (sawBlank) {
      tight = false;
    }

    let task: ListItem["task"] = null;
    const firstLine = itemLines[0] ?? "";
    const taskMatch = /^\[([ xX])\][ \t]+/.exec(firstLine);
    if (taskMatch !== null) {
      task = (taskMatch[1] ?? " ").trim().length > 0 ? "checked" : "unchecked";
      itemLines[0] = firstLine.slice(taskMatch[0].length);
    }

    const children =
      depth < maxDepth ? parseBlocks(itemLines, depth + 1, maxDepth) : [{ type: "paragraph" as const, text: itemLines.join("\n") }];
    items.push({ task, children });
    resumeIndex = blankBeforeNext ? i - 1 : i;
  }

  // A trailing blank line that is not followed by another item of this list
  // belongs to the surrounding document, not to the list.
  return { block: { type: "list", ordered, start, tight, items }, next: blankBeforeNext ? resumeIndex : i };
}

/* ------------------------------------------------------------------ */
/* HTML rendering                                                      */
/* ------------------------------------------------------------------ */

interface RenderEnv {
  headings: MarkdownHeading[];
  usedIds: Map<string, number>;
  idPrefix: string;
}

function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .slice(0, 80);
  return slug.length > 0 ? slug : "section";
}

function uniqueId(env: RenderEnv, text: string): string {
  const base = `${env.idPrefix}${slugify(text)}`;
  const count = env.usedIds.get(base) ?? 0;
  env.usedIds.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

function renderBlocks(blocks: readonly Block[], env: RenderEnv, tightParagraphs: boolean): string {
  const out: string[] = [];
  for (const block of blocks) {
    switch (block.type) {
      case "heading": {
        const inner = renderInline(block.text);
        const plain = stripHtmlTags(inner);
        const id = uniqueId(env, plain);
        env.headings.push({ level: block.level, text: plain, id });
        out.push(`<h${block.level} id="${escapeHtml(id)}">${inner}</h${block.level}>`);
        break;
      }
      case "paragraph": {
        const inner = renderInline(block.text);
        out.push(tightParagraphs ? inner : `<p>${inner}</p>`);
        break;
      }
      case "code": {
        const langClass = block.lang.length > 0 ? ` class="language-${escapeHtml(block.lang)}"` : "";
        const langLabel = block.lang.length > 0 ? ` data-lang="${escapeHtml(block.lang)}"` : "";
        out.push(`<pre class="md-code"${langLabel}><code${langClass}>${escapeHtml(block.code)}</code></pre>`);
        break;
      }
      case "blockquote":
        out.push(`<blockquote>${renderBlocks(block.children, env, false)}</blockquote>`);
        break;
      case "hr":
        out.push("<hr>");
        break;
      case "table": {
        const alignAttr = (index: number): string => {
          const value = block.align[index];
          return value === null || value === undefined ? "" : ` style="text-align:${value}"`;
        };
        const head = block.header.map((cell, index) => `<th${alignAttr(index)}>${renderInline(cell)}</th>`).join("");
        const body = block.rows
          .map((row) => `<tr>${row.map((cell, index) => `<td${alignAttr(index)}>${renderInline(cell)}</td>`).join("")}</tr>`)
          .join("");
        out.push(`<div class="md-table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`);
        break;
      }
      case "list": {
        const tag = block.ordered ? "ol" : "ul";
        const hasTasks = block.items.some((item) => item.task !== null);
        const startAttr = block.ordered && block.start !== 1 ? ` start="${block.start}"` : "";
        const classAttr = hasTasks ? ' class="md-task-list"' : "";
        const items = block.items
          .map((item) => {
            const content = renderBlocks(item.children, env, block.tight);
            if (item.task === null) {
              return `<li>${content}</li>`;
            }
            const checked = item.task === "checked";
            const box = `<span class="md-task-box${checked ? " md-task-done" : ""}" aria-hidden="true">${checked ? "\u2713" : ""}</span>`;
            return `<li class="md-task${checked ? " md-task-checked" : ""}">${box}<span class="md-task-text">${content}</span></li>`;
          })
          .join("");
        out.push(`<${tag}${startAttr}${classAttr}>${items}</${tag}>`);
        break;
      }
      default:
        break;
    }
  }
  return out.join("\n");
}

function normalizeSource(markdown: string): string[] {
  return markdown
    .replace(/[\uE000\uE001\u0000]/g, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => {
      let result = "";
      let column = 0;
      for (const ch of line) {
        if (ch === "\t") {
          const spaces = 4 - (column % 4);
          result += " ".repeat(spaces);
          column += spaces;
        } else {
          result += ch;
          column++;
        }
      }
      return result;
    });
}

/**
 * Converts Markdown into an HTML fragment plus a heading outline.
 */
export function renderMarkdown(markdown: string, options: MarkdownToHtmlOptions = {}): MarkdownRenderResult {
  if (typeof markdown !== "string" || markdown.trim().length === 0) {
    return { html: "", headings: [], title: null };
  }
  const maxDepth = Math.max(1, Math.min(options.maxDepth ?? 12, 24));
  const prefix = typeof options.headingIdPrefix === "string" ? options.headingIdPrefix.replace(/[^A-Za-z0-9_-]/g, "") : "";
  const blocks = parseBlocks(normalizeSource(markdown), 0, maxDepth);
  const env: RenderEnv = { headings: [], usedIds: new Map(), idPrefix: prefix };
  const html = renderBlocks(blocks, env, false);
  const firstH1 = env.headings.find((heading) => heading.level === 1) ?? env.headings[0];
  return { html, headings: env.headings, title: firstH1?.text ?? null };
}

/**
 * Converts Markdown into a sanitized HTML fragment (no <html> wrapper).
 */
export function markdownToHtml(markdown: string, options: MarkdownToHtmlOptions = {}): string {
  return renderMarkdown(markdown, options).html;
}

/** Alias used by the browser free-tool runtime. */
export const renderMarkdownToHtml = markdownToHtml;

/* ------------------------------------------------------------------ */
/* Print themes                                                        */
/* ------------------------------------------------------------------ */

interface ThemeSpec {
  bodyFont: (brand: BrandContext) => string;
  headingFont: (brand: BrandContext) => string;
  fonts: (brand: BrandContext) => AllowedFontFamily[];
  css: (brand: BrandContext) => string;
}

const MONO_STACK = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const GITHUB_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif';

const THEMES: Readonly<Record<MarkdownTheme, ThemeSpec>> = {
  clean: {
    bodyFont: (brand) => brand.font_stack,
    headingFont: (brand) => brand.font_stack,
    fonts: (brand) => (isAllowedFontFamily(brand.font_family) ? [brand.font_family, "JetBrains Mono"] : ["JetBrains Mono"]),
    css: () => `
.md-body{font-size:11pt;line-height:1.65}
.md-body h1{font-size:24pt;line-height:1.2;margin:0 0 14pt;letter-spacing:-.01em}
.md-body h2{font-size:16pt;margin:22pt 0 8pt;padding-bottom:4pt;border-bottom:1px solid #e2e8f0}
.md-body h3{font-size:13pt;margin:18pt 0 6pt}
.md-body h4,.md-body h5,.md-body h6{font-size:11pt;margin:14pt 0 4pt;text-transform:uppercase;letter-spacing:.04em;color:#475569}
.md-body a{color:var(--rc-accent)}
.md-body blockquote{border-left:3px solid var(--rc-accent);background:#f8fafc;color:#334155}
.md-body th{background:#f1f5f9}
`
  },
  github: {
    bodyFont: () => GITHUB_STACK,
    headingFont: () => GITHUB_STACK,
    fonts: () => ["JetBrains Mono"],
    css: () => `
.md-body{font-size:10.5pt;line-height:1.6;color:#1f2328}
.md-body h1,.md-body h2{padding-bottom:.3em;border-bottom:1px solid #d1d9e0}
.md-body h1{font-size:22pt;margin:0 0 12pt}
.md-body h2{font-size:16pt;margin:20pt 0 10pt}
.md-body h3{font-size:13pt;margin:16pt 0 8pt}
.md-body h4,.md-body h5,.md-body h6{font-size:11pt;margin:14pt 0 6pt}
.md-body a{color:#0969da;text-decoration:none}
.md-body code{background:rgba(129,139,152,.12)}
.md-body pre.md-code{background:#f6f8fa;border:1px solid #d1d9e0}
.md-body blockquote{border-left:4px solid #d1d9e0;color:#59636e;background:transparent}
.md-body th{background:#f6f8fa}
.md-body tr:nth-child(2n) td{background:#f6f8fa}
`
  },
  executive: {
    bodyFont: (brand) => brand.font_stack,
    headingFont: () => '"Playfair Display", Georgia, "Times New Roman", serif',
    fonts: (brand) => (isAllowedFontFamily(brand.font_family) ? [brand.font_family, "Playfair Display", "JetBrains Mono"] : ["Playfair Display", "JetBrains Mono"]),
    css: () => `
.md-body{font-size:11pt;line-height:1.7;color:#1e293b}
.md-body h1{font-size:28pt;line-height:1.15;margin:0 0 16pt;color:var(--rc-primary)}
.md-body h1::after{content:"";display:block;width:56pt;height:3pt;margin-top:10pt;background:var(--rc-accent)}
.md-body h2{font-size:17pt;margin:26pt 0 10pt;color:var(--rc-primary)}
.md-body h3{font-size:13pt;margin:18pt 0 6pt;color:var(--rc-primary)}
.md-body h4,.md-body h5,.md-body h6{font-size:10pt;margin:14pt 0 4pt;text-transform:uppercase;letter-spacing:.08em;color:var(--rc-accent)}
.md-body a{color:var(--rc-accent)}
.md-body blockquote{border-left:4px solid var(--rc-accent);background:#f8fafc;font-size:12pt;font-style:italic;color:#334155}
.md-body th{background:var(--rc-primary);color:#ffffff;border-color:var(--rc-primary)}
.md-body tr:nth-child(2n) td{background:#f8fafc}
.md-doc-header{border-bottom:none;padding:18pt 20pt;margin:0 0 24pt;background:var(--rc-primary);color:#ffffff;border-radius:6pt}
.md-doc-header .md-doc-brand,.md-doc-header .md-doc-title{color:#ffffff}
`
  },
  academic: {
    bodyFont: () => '"Lora", Georgia, Cambria, "Times New Roman", serif',
    headingFont: () => '"Lora", Georgia, Cambria, "Times New Roman", serif',
    fonts: () => ["Lora", "JetBrains Mono"],
    css: () => `
.md-body{font-size:11.5pt;line-height:1.75;text-align:justify;hyphens:auto;color:#111827}
.md-body h1{font-size:22pt;text-align:center;margin:0 0 18pt;font-weight:700}
.md-body h2{font-size:15pt;margin:24pt 0 8pt;font-variant:small-caps;letter-spacing:.02em}
.md-body h3{font-size:12.5pt;margin:18pt 0 6pt;font-style:italic}
.md-body h4,.md-body h5,.md-body h6{font-size:11.5pt;margin:14pt 0 4pt}
.md-body p{text-indent:1.5em;margin:0 0 6pt}
.md-body h1+p,.md-body h2+p,.md-body h3+p,.md-body blockquote p,.md-body li p{text-indent:0}
.md-body a{color:#1e3a8a}
.md-body blockquote{border-left:none;margin:12pt 28pt;padding:0;font-size:10.5pt;color:#374151;background:transparent}
.md-body th{border-top:1.5pt solid #111827;border-bottom:1pt solid #111827;background:transparent}
.md-body td{border:none;border-bottom:.5pt solid #d1d5db}
.md-body table{border-bottom:1.5pt solid #111827}
`
  }
};

const BASE_PRINT_CSS = `
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0}
body{background:#ffffff;color:var(--rc-text);-webkit-print-color-adjust:exact;print-color-adjust:exact;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}
.md-page{max-width:820px;margin:0 auto;padding:48px 56px}
.md-doc-header{display:flex;align-items:center;gap:14pt;padding:0 0 14pt;margin:0 0 22pt;border-bottom:2px solid var(--rc-accent)}
.md-doc-logo{height:34pt;width:auto;max-width:160pt;object-fit:contain}
.md-doc-meta{display:flex;flex-direction:column;gap:2pt;min-width:0}
.md-doc-brand{font-size:9pt;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--rc-accent)}
.md-doc-title{font-size:15pt;font-weight:700;line-height:1.25;color:var(--rc-primary)}
.md-doc-footer{margin-top:28pt;padding-top:10pt;border-top:1px solid #e2e8f0;font-size:8.5pt;color:#64748b;display:flex;justify-content:space-between;gap:12pt}
.md-body>*:first-child{margin-top:0}
.md-body p{margin:0 0 10pt;orphans:3;widows:3}
.md-body ul,.md-body ol{margin:0 0 10pt;padding-left:20pt}
.md-body li{margin:2pt 0}
.md-body li>p{margin:0 0 4pt}
.md-body ul.md-task-list{list-style:none;padding-left:4pt}
.md-body li.md-task{display:flex;align-items:flex-start;gap:6pt}
.md-body .md-task-box{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:10pt;height:10pt;margin-top:3pt;border:1.2pt solid #94a3b8;border-radius:2pt;font-size:8pt;line-height:1;color:#ffffff}
.md-body .md-task-done{background:var(--rc-accent);border-color:var(--rc-accent)}
.md-body .md-task-checked .md-task-text{color:#64748b}
.md-body code{font-family:${MONO_STACK};font-size:.88em;padding:1pt 4pt;border-radius:3pt;background:#f1f5f9}
.md-body pre.md-code{font-family:${MONO_STACK};font-size:9pt;line-height:1.5;margin:0 0 12pt;padding:10pt 12pt;border-radius:5pt;background:#0f172a;color:#e2e8f0;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere}
.md-body pre.md-code code{padding:0;background:transparent;color:inherit;font-size:inherit}
.md-body blockquote{margin:0 0 12pt;padding:8pt 14pt;border-radius:0 4pt 4pt 0}
.md-body blockquote>*:last-child{margin-bottom:0}
.md-body hr{border:none;border-top:1px solid #e2e8f0;margin:18pt 0}
.md-body img{max-width:100%;height:auto;border-radius:4pt}
.md-body .md-image-blocked{color:#94a3b8;font-style:italic}
.md-table-wrap{margin:0 0 12pt;overflow:hidden}
.md-body table{width:100%;border-collapse:collapse;font-size:9.5pt}
.md-body th,.md-body td{padding:5pt 8pt;border:1px solid #e2e8f0;text-align:left;vertical-align:top}
.md-body th{font-weight:600}
.md-body thead{display:table-header-group}
.md-body h1,.md-body h2,.md-body h3,.md-body h4,.md-body h5,.md-body h6{break-after:avoid;page-break-after:avoid}
.md-body pre,.md-body blockquote,.md-body img,.md-body tr,.md-table-wrap,.md-doc-header{break-inside:avoid;page-break-inside:avoid}
@media print{.md-page{max-width:none;margin:0;padding:0}.md-doc-footer{display:none}}
`;

const PAGE_SIZE_KEYWORDS: Readonly<Record<PageFormat, string>> = {
  a3: "A3",
  a4: "A4",
  a5: "A5",
  letter: "letter",
  legal: "legal",
  tabloid: "ledger"
};

function pageCss(options: {
  pageFormat: PageFormat;
  landscape: boolean;
  title: string;
  brand: BrandContext;
  showPageNumbers: boolean;
  bodyFont: string;
}): string {
  const size = `${PAGE_SIZE_KEYWORDS[options.pageFormat]}${options.landscape ? " landscape" : ""}`;
  const marginFont = `font-family:${options.bodyFont};font-size:8pt;color:#64748b`;
  const titleText = options.title.length > 0 ? `"${escapeCssString(options.title.slice(0, 120))}"` : "none";
  const brandText = options.brand.name.length > 0 ? `"${escapeCssString(options.brand.name.slice(0, 80))}"` : "none";
  const footerText = options.brand.footer_text.length > 0 ? `"${escapeCssString(options.brand.footer_text.slice(0, 160))}"` : "none";
  const pageNumbers = options.showPageNumbers ? '"Page " counter(page) " of " counter(pages)' : "none";
  return `
@page{size:${size};margin:20mm 18mm 22mm 18mm;
@top-left{content:${titleText};${marginFont}}
@top-right{content:${brandText};${marginFont}}
@bottom-left{content:${footerText};${marginFont}}
@bottom-right{content:${pageNumbers};${marginFont}}}
@page:first{@top-left{content:none}@top-right{content:none}}
`;
}

function safeLang(value: string | undefined): string {
  return typeof value === "string" && /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(value) ? value : "en";
}

/**
 * Renders Markdown into a complete, print-ready HTML document using one of
 * four themes (clean, github, executive, academic) with Brand Kit colors,
 * optional logo, running page header/footer and page numbers.
 */
export function markdownToPrintHtml(markdown: string, options: MarkdownPrintOptions = {}): string {
  const themeName: MarkdownTheme = options.theme !== undefined && options.theme in THEMES ? options.theme : "clean";
  const theme = THEMES[themeName];
  const brand = resolveBrandContext(options.brandKit ?? null, undefined, options.brandFallbackName ?? null);
  const rendered = renderMarkdown(markdown, options);

  const explicitTitle = typeof options.title === "string" ? options.title.trim().slice(0, 200) : "";
  const documentTitle = explicitTitle.length > 0 ? explicitTitle : (rendered.title ?? brand.name ?? BRAND.name);
  const showHeader = options.showHeader !== false;
  const showLogo = options.showLogo !== false && brand.has_logo;
  const format = options.format === "png" ? "png" : "pdf";

  const headerParts: string[] = [];
  if (showHeader && (showLogo || brand.name.length > 0 || explicitTitle.length > 0)) {
    const logo = showLogo ? `<img class="md-doc-logo" src="${escapeHtml(brand.logo_url)}" alt="${escapeHtml(brand.name)}" crossorigin="anonymous">` : "";
    const brandLine = brand.name.length > 0 ? `<span class="md-doc-brand">${escapeHtml(brand.name)}</span>` : "";
    const titleLine = explicitTitle.length > 0 ? `<span class="md-doc-title">${escapeHtml(explicitTitle)}</span>` : "";
    headerParts.push(`<header class="md-doc-header">${logo}<div class="md-doc-meta">${brandLine}${titleLine}</div></header>`);
  }

  const footerLeft = brand.footer_text.length > 0 ? escapeHtml(brand.footer_text) : escapeHtml(brand.name);
  const footer =
    format === "png" && footerLeft.length > 0
      ? `<footer class="md-doc-footer"><span>${footerLeft}</span><span>${escapeHtml(documentTitle)}</span></footer>`
      : "";

  const ribbon =
    options.previewRibbon === true
      ? `<div class="rc-preview-ribbon" aria-hidden="true">${escapeHtml(BRAND.previewRibbonText)}</div>`
      : "";
  const ribbonCss =
    options.previewRibbon === true
      ? ".rc-preview-ribbon{position:fixed;top:22px;right:-58px;z-index:2147483647;transform:rotate(45deg);width:240px;padding:6px 0;" +
        "text-align:center;font:600 11px/1.2 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;letter-spacing:.04em;color:#ffffff;" +
        "background:rgba(15,23,42,.82);pointer-events:none}"
      : "";

  const bodyFont = theme.bodyFont(brand);
  const headingFont = theme.headingFont(brand);
  const rootVars =
    `:root{--rc-primary:${brand.primary_color};--rc-accent:${brand.accent_color};--rc-text:${brand.text_color}}\n` +
    `body{font-family:${bodyFont}}\n` +
    `.md-body h1,.md-body h2,.md-body h3,.md-body h4,.md-body h5,.md-body h6,.md-doc-title{font-family:${headingFont}}\n`;

  const css =
    rootVars +
    BASE_PRINT_CSS +
    theme.css(brand) +
    pageCss({
      pageFormat: options.pageFormat ?? "a4",
      landscape: options.landscape === true,
      title: documentTitle,
      brand,
      showPageNumbers: options.showPageNumbers !== false,
      bodyFont
    }) +
    ribbonCss;

  return (
    `<!DOCTYPE html>\n<html lang="${safeLang(options.lang)}">\n<head>\n<meta charset="utf-8">\n` +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    `<title>${escapeHtml(documentTitle)}</title>\n` +
    `${googleFontsLinkTags(theme.fonts(brand))}\n` +
    `<style>${css.replace(/</g, "\\3C ")}</style>\n` +
    `</head>\n<body class="md-theme-${themeName} md-format-${format}">\n` +
    `<main class="md-page">\n${headerParts.join("")}\n<article class="md-body">\n${rendered.html}\n</article>\n${footer}\n</main>\n${ribbon}\n` +
    `</body>\n</html>\n`
  );
}
