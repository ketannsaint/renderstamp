/**
 * RenderStamp template compiler.
 *
 * A small, Handlebars-compatible subset implemented as a real parser plus a
 * tree-walking renderer. There is NO eval and NO new Function anywhere.
 *
 * Supported syntax:
 *   {{path.to.value}}                 HTML-escaped interpolation
 *   {{{path}}}                        treated exactly like {{path}} (still escaped)
 *   {{#each items}}...{{else}}...{{/each}}
 *       {{this}} {{this.name}} {{name}} {{@index}} {{@number}} {{@first}} {{@last}} {{@key}} {{../parent}}
 *   {{#if cond}}...{{else}}...{{/if}}   {{#unless cond}}...{{/unless}}
 *   {{qr value size=160 margin=4 ecl="M" dark="#000000" light="#ffffff"}}
 *   {{currency amount "USD" locale="en-US"}}
 *   {{date value "medium" locale="en-US" timezone="UTC"}}
 *   {{default value "fallback"}}
 *   {{number value 2}}  {{upper value}}  {{lower value}}
 *   {{! comment }}  {{!-- comment --}}  \{{ literal braces
 *
 * Brand Kit values are always available as {{brand.*}}.
 */

import {
  BRAND,
  DEFAULT_BRAND_KIT_VALUES,
  googleFontsHref,
  googleFontsLinkTags,
  isAllowedFontFamily,
  isValidCustomFontFamily,
  safeFontStack
} from "./brand.js";
import { RENDER_LIMITS } from "./plans.js";
import { parseQrErrorCorrectionLevel, safeRenderQrSvg } from "./qr.js";
import { barcodeSvg, barChartSvg } from "./svg-helpers.js";
import {
  escapeCssString,
  escapeCssValue,
  escapeHtml,
  safeHexColor,
  sanitizeCss,
  sanitizeHtml,
  validateExternalUrl
} from "./sanitizer.js";
import type { JsonSchemaObject, JsonSchemaProperty, TemplateKind, VariableWidget } from "./types.js";

/* ------------------------------------------------------------------ */
/* Errors & warnings                                                   */
/* ------------------------------------------------------------------ */

export class TemplateSyntaxError extends Error {
  override name = "TemplateSyntaxError";
  readonly offset: number;
  readonly line: number;
  readonly column: number;

  constructor(message: string, source: string, offset: number) {
    const { line, column } = locate(source, offset);
    super(`${message} (line ${line}, column ${column})`);
    this.offset = offset;
    this.line = line;
    this.column = column;
  }
}

export class TemplateRenderError extends Error {
  override name = "TemplateRenderError";
  readonly code: "OUTPUT_TOO_LARGE" | "TOO_MANY_ITERATIONS" | "TOO_MANY_QR_CODES";

  constructor(code: "OUTPUT_TOO_LARGE" | "TOO_MANY_ITERATIONS" | "TOO_MANY_QR_CODES", message: string) {
    super(message);
    this.code = code;
  }
}

export type CompileWarningCode = "LOOP_TRUNCATED" | "QR_FAILED" | "INVALID_CURRENCY" | "INVALID_DATE" | "INVALID_NUMBER";

export interface CompileWarning {
  code: CompileWarningCode;
  message: string;
}

function locate(source: string, offset: number): { line: number; column: number } {
  let line = 1;
  let lastNewline = -1;
  const end = Math.min(Math.max(offset, 0), source.length);
  for (let i = 0; i < end; i++) {
    if (source.charCodeAt(i) === 10) {
      line++;
      lastNewline = i;
    }
  }
  return { line, column: end - lastNewline };
}

/* ------------------------------------------------------------------ */
/* Limits                                                              */
/* ------------------------------------------------------------------ */

export const COMPILER_LIMITS = {
  maxLoopItems: RENDER_LIMITS.maxLoopItems,
  maxTotalIterations: 20000,
  maxOutputLength: 4_000_000,
  maxBlockDepth: 32,
  maxQrCodes: 250,
  maxHelperArgs: 8
} as const;

/* ------------------------------------------------------------------ */
/* AST                                                                 */
/* ------------------------------------------------------------------ */

type SpecialVariable = "index" | "number" | "first" | "last" | "key";

interface PathRef {
  raw: string;
  root: boolean;
  parentDepth: number;
  isThis: boolean;
  special: SpecialVariable | null;
  segments: string[];
}

type Literal = string | number | boolean | null;

type Operand = { type: "path"; path: PathRef } | { type: "literal"; value: Literal };

export type HelperName =
  | "qr"
  | "barcode"
  | "chart"
  | "currency"
  | "date"
  | "default"
  | "number"
  | "upper"
  | "lower"
  | "markdown"
  | "add"
  | "sub"
  | "mul"
  | "div"
  | "round"
  | "pct"
  | "eq"
  | "ne"
  | "gt"
  | "lt"
  | "gte"
  | "lte"
  | "and"
  | "or"
  | "not"
  | "truncate"
  | "initials"
  | "coalesce";

const HELPER_NAMES: ReadonlySet<string> = new Set<HelperName>([
  "qr",
  "barcode",
  "chart",
  "currency",
  "date",
  "default",
  "number",
  "upper",
  "lower",
  "markdown",
  "add",
  "sub",
  "mul",
  "div",
  "round",
  "pct",
  "eq",
  "ne",
  "gt",
  "lt",
  "gte",
  "lte",
  "and",
  "or",
  "not",
  "truncate",
  "initials",
  "coalesce"
]);

type Expression =
  | { kind: "operand"; operand: Operand }
  | { kind: "helper"; name: HelperName; args: Operand[]; hash: Map<string, Operand> };

interface TextNode {
  type: "text";
  value: string;
}

interface OutputNode {
  type: "output";
  expression: Expression;
  cssContext: boolean;
}

interface EachNode {
  type: "each";
  target: PathRef;
  body: TemplateNode[];
  inverse: TemplateNode[];
}

interface IfNode {
  type: "if";
  negate: boolean;
  condition: Expression;
  body: TemplateNode[];
  inverse: TemplateNode[];
}

type TemplateNode = TextNode | OutputNode | EachNode | IfNode;

/* ------------------------------------------------------------------ */
/* Tokenizer & parser                                                  */
/* ------------------------------------------------------------------ */

const BLOCKED_SEGMENTS: ReadonlySet<string> = new Set(["__proto__", "constructor", "prototype", "__definegetter__", "__definesetter__", "__lookupgetter__", "__lookupsetter__"]);
const SEGMENT_REGEX = /^[A-Za-z0-9_$-]+$/;

interface StyleRange {
  start: number;
  end: number;
}

function findStyleRanges(source: string): StyleRange[] {
  const ranges: StyleRange[] = [];
  const openRegex = /<style\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = openRegex.exec(source)) !== null) {
    const start = match.index + match[0].length;
    const closeRegex = /<\/style\s*>/gi;
    closeRegex.lastIndex = start;
    const close = closeRegex.exec(source);
    const end = close === null ? source.length : close.index;
    ranges.push({ start, end });
    openRegex.lastIndex = end;
  }
  return ranges;
}

function inRanges(ranges: readonly StyleRange[], offset: number): boolean {
  for (const range of ranges) {
    if (offset >= range.start && offset < range.end) {
      return true;
    }
  }
  return false;
}

function parsePath(raw: string, source: string, offset: number): PathRef {
  let text = raw;
  let parentDepth = 0;
  let root = false;

  if (text.startsWith("@root")) {
    root = true;
    text = text.slice(5);
    if (text.startsWith(".")) {
      text = text.slice(1);
    } else if (text.length > 0) {
      throw new TemplateSyntaxError(`Invalid path "${raw}"`, source, offset);
    }
    if (text.length === 0) {
      return { raw, root, parentDepth: 0, isThis: true, special: null, segments: [] };
    }
  }

  while (text.startsWith("../")) {
    parentDepth++;
    text = text.slice(3);
  }
  if (text === "..") {
    parentDepth++;
    text = "this";
  }

  if (text.startsWith("@")) {
    const name = text.slice(1);
    if (name === "index" || name === "number" || name === "first" || name === "last" || name === "key") {
      return { raw, root: false, parentDepth, isThis: false, special: name, segments: [] };
    }
    throw new TemplateSyntaxError(`Unknown data variable "${raw}"`, source, offset);
  }

  let isThis = false;
  if (text === "this" || text === ".") {
    return { raw, root, parentDepth, isThis: true, special: null, segments: [] };
  }
  if (text.startsWith("this.")) {
    isThis = true;
    text = text.slice(5);
  } else if (text.startsWith("./")) {
    isThis = true;
    text = text.slice(2);
  }

  const segments = text.split(".");
  for (const segment of segments) {
    if (!SEGMENT_REGEX.test(segment)) {
      throw new TemplateSyntaxError(`Invalid path "${raw}"`, source, offset);
    }
  }
  return { raw, root, parentDepth, isThis, special: null, segments };
}

function tokenizeExpression(content: string, source: string, offset: number): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < content.length) {
    const ch = content.charAt(i);
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    let token = "";
    while (i < content.length && !/\s/.test(content.charAt(i))) {
      const c = content.charAt(i);
      if (c === '"' || c === "'") {
        const end = content.indexOf(c, i + 1);
        if (end < 0) {
          throw new TemplateSyntaxError("Unterminated string literal", source, offset);
        }
        token += content.slice(i, end + 1);
        i = end + 1;
      } else {
        token += c;
        i++;
      }
    }
    tokens.push(token);
  }
  return tokens;
}

function parseOperand(token: string, source: string, offset: number): Operand {
  if ((token.startsWith('"') && token.endsWith('"') && token.length >= 2) || (token.startsWith("'") && token.endsWith("'") && token.length >= 2)) {
    return { type: "literal", value: token.slice(1, -1) };
  }
  if (/^-?\d+(?:\.\d+)?$/.test(token)) {
    return { type: "literal", value: Number(token) };
  }
  if (token === "true" || token === "false") {
    return { type: "literal", value: token === "true" };
  }
  if (token === "null" || token === "undefined") {
    return { type: "literal", value: null };
  }
  return { type: "path", path: parsePath(token, source, offset) };
}

function parseExpression(content: string, source: string, offset: number): Expression {
  const tokens = tokenizeExpression(content, source, offset);
  const first = tokens[0];
  if (first === undefined) {
    throw new TemplateSyntaxError("Empty expression", source, offset);
  }
  if (tokens.length === 1) {
    return { kind: "operand", operand: parseOperand(first, source, offset) };
  }
  if (!HELPER_NAMES.has(first)) {
    throw new TemplateSyntaxError(`Unknown helper "${first}"`, source, offset);
  }
  const args: Operand[] = [];
  const hash = new Map<string, Operand>();
  for (const token of tokens.slice(1)) {
    const hashMatch = /^([A-Za-z_][A-Za-z0-9_]*)=(.+)$/.exec(token);
    if (hashMatch !== null && !token.startsWith('"') && !token.startsWith("'")) {
      hash.set((hashMatch[1] ?? "").toLowerCase(), parseOperand(hashMatch[2] ?? "", source, offset));
    } else {
      args.push(parseOperand(token, source, offset));
    }
  }
  if (args.length + hash.size > COMPILER_LIMITS.maxHelperArgs) {
    throw new TemplateSyntaxError(`Too many arguments for helper "${first}"`, source, offset);
  }
  return { kind: "helper", name: first as HelperName, args, hash };
}

interface OpenBlock {
  kind: "each" | "if" | "unless";
  offset: number;
  node: EachNode | IfNode;
  inElse: boolean;
}

export interface ParsedTemplate {
  readonly nodes: readonly TemplateNode[];
}

function parseTemplate(source: string): ParsedTemplate {
  const root: TemplateNode[] = [];
  const stack: OpenBlock[] = [];
  const styleRanges = findStyleRanges(source);

  const currentList = (): TemplateNode[] => {
    const top = stack[stack.length - 1];
    if (top === undefined) {
      return root;
    }
    return top.inElse ? top.node.inverse : top.node.body;
  };

  const pushText = (text: string): void => {
    if (text.length === 0) {
      return;
    }
    const list = currentList();
    const last = list[list.length - 1];
    if (last !== undefined && last.type === "text") {
      last.value += text;
    } else {
      list.push({ type: "text", value: text });
    }
  };

  let pos = 0;
  while (pos < source.length) {
    const open = source.indexOf("{{", pos);
    if (open < 0) {
      pushText(source.slice(pos));
      break;
    }
    if (open > 0 && source.charAt(open - 1) === "\\") {
      pushText(source.slice(pos, open - 1));
      pushText("{{");
      pos = open + 2;
      continue;
    }
    pushText(source.slice(pos, open));

    if (source.startsWith("{{!--", open)) {
      const end = source.indexOf("--}}", open + 5);
      if (end < 0) {
        throw new TemplateSyntaxError("Unterminated comment", source, open);
      }
      pos = end + 4;
      continue;
    }
    if (source.startsWith("{{!", open)) {
      const end = source.indexOf("}}", open + 3);
      if (end < 0) {
        throw new TemplateSyntaxError("Unterminated comment", source, open);
      }
      pos = end + 2;
      continue;
    }

    const triple = source.startsWith("{{{", open);
    const closeToken = triple ? "}}}" : "}}";
    const contentStart = open + (triple ? 3 : 2);
    const close = source.indexOf(closeToken, contentStart);
    if (close < 0) {
      throw new TemplateSyntaxError("Unclosed {{ tag", source, open);
    }
    let content = source.slice(contentStart, close).trim();
    pos = close + closeToken.length;

    if (content.startsWith("~")) {
      content = content.slice(1).trim();
    }
    if (content.endsWith("~")) {
      content = content.slice(0, -1).trim();
    }

    if (content.length === 0) {
      throw new TemplateSyntaxError("Empty {{ }} tag", source, open);
    }

    if (!triple && content.startsWith("#")) {
      const blockMatch = /^#(each|if|unless)\s+([\s\S]+)$/.exec(content);
      if (blockMatch === null) {
        throw new TemplateSyntaxError(`Unsupported block "${content.split(/\s+/)[0] ?? content}"`, source, open);
      }
      if (stack.length >= COMPILER_LIMITS.maxBlockDepth) {
        throw new TemplateSyntaxError("Blocks are nested too deeply", source, open);
      }
      const kind = blockMatch[1] as "each" | "if" | "unless";
      const argument = (blockMatch[2] ?? "").trim();
      let node: EachNode | IfNode;
      if (kind === "each") {
        const tokens = tokenizeExpression(argument, source, open);
        const targetToken = tokens[0];
        if (tokens.length !== 1 || targetToken === undefined) {
          throw new TemplateSyntaxError("{{#each}} expects exactly one path", source, open);
        }
        const operand = parseOperand(targetToken, source, open);
        if (operand.type !== "path") {
          throw new TemplateSyntaxError("{{#each}} expects a path", source, open);
        }
        node = { type: "each", target: operand.path, body: [], inverse: [] };
      } else {
        node = { type: "if", negate: kind === "unless", condition: parseExpression(argument, source, open), body: [], inverse: [] };
      }
      currentList().push(node);
      stack.push({ kind, offset: open, node, inElse: false });
      continue;
    }

    if (!triple && content.startsWith("/")) {
      const name = content.slice(1).trim();
      const top = stack.pop();
      if (top === undefined) {
        throw new TemplateSyntaxError(`Unexpected {{/${name}}}`, source, open);
      }
      if (top.kind !== name) {
        throw new TemplateSyntaxError(`Expected {{/${top.kind}}} but found {{/${name}}}`, source, open);
      }
      continue;
    }

    if (!triple && /^else\s+/.test(content)) {
      throw new TemplateSyntaxError("{{else if}} is not supported; nest an {{#if}} block inside {{else}} instead", source, open);
    }

    if (!triple && (content === "else" || content === "^")) {
      const top = stack[stack.length - 1];
      if (top === undefined) {
        throw new TemplateSyntaxError("{{else}} outside of a block", source, open);
      }
      if (top.inElse) {
        throw new TemplateSyntaxError("Duplicate {{else}} in block", source, open);
      }
      top.inElse = true;
      continue;
    }

    currentList().push({
      type: "output",
      expression: parseExpression(content, source, open),
      cssContext: inRanges(styleRanges, open)
    });
  }

  const unclosed = stack[stack.length - 1];
  if (unclosed !== undefined) {
    throw new TemplateSyntaxError(`Unclosed {{#${unclosed.kind}}} block`, source, unclosed.offset);
  }
  return { nodes: root };
}

const PARSE_CACHE_MAX_ENTRIES = 64;
const PARSE_CACHE_MAX_SOURCE = 200_000;
const PARSE_CACHE_MAX_TOTAL = 4_000_000;
const PARSE_CACHE = new Map<string, ParsedTemplate>();
let parseCacheTotal = 0;

/**
 * Parses (and caches) a template. Throws TemplateSyntaxError on invalid input.
 */
export function parseTemplateSource(source: string): ParsedTemplate {
  const cached = PARSE_CACHE.get(source);
  if (cached !== undefined) {
    PARSE_CACHE.delete(source);
    PARSE_CACHE.set(source, cached);
    return cached;
  }
  const parsed = parseTemplate(source);
  if (source.length <= PARSE_CACHE_MAX_SOURCE) {
    PARSE_CACHE.set(source, parsed);
    parseCacheTotal += source.length;
    while (PARSE_CACHE.size > PARSE_CACHE_MAX_ENTRIES || parseCacheTotal > PARSE_CACHE_MAX_TOTAL) {
      const oldest = PARSE_CACHE.keys().next();
      if (oldest.done === true) {
        break;
      }
      PARSE_CACHE.delete(oldest.value);
      parseCacheTotal -= oldest.value.length;
    }
  }
  return parsed;
}

/**
 * Validates template syntax without rendering.
 */
export function validateTemplateSyntax(
  source: string
): { ok: true } | { ok: false; message: string; line: number; column: number } {
  try {
    parseTemplateSource(source);
    return { ok: true };
  } catch (error: unknown) {
    if (error instanceof TemplateSyntaxError) {
      return { ok: false, message: error.message, line: error.line, column: error.column };
    }
    throw error;
  }
}

/* ------------------------------------------------------------------ */
/* Brand Kit context                                                   */
/* ------------------------------------------------------------------ */

export interface BrandKitLike {
  name?: string | null | undefined;
  logo_url?: string | null | undefined;
  primary_color?: string | null | undefined;
  accent_color?: string | null | undefined;
  text_color?: string | null | undefined;
  font_family?: string | null | undefined;
  footer_text?: string | null | undefined;
}

export interface BrandContext {
  name: string;
  logo_url: string;
  has_logo: boolean;
  primary_color: string;
  accent_color: string;
  text_color: string;
  font_family: string;
  font_stack: string;
  font_css_url: string;
  footer_text: string;
}

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLength) : null;
}

function safeLogoUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }
  const result = validateExternalUrl(value);
  return result.ok ? result.url : null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function ownValue(record: Record<string, unknown>, key: string): unknown {
  return Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;
}

/**
 * Builds the {{brand.*}} context from a Brand Kit plus optional per-render
 * overrides (data.brand). Every value is validated: colors must be strict
 * #rrggbb, fonts must be allowlisted and logos must be safe URLs.
 */
export function resolveBrandContext(
  kit?: BrandKitLike | null,
  overrides?: unknown,
  fallbackName?: string | null
): BrandContext {
  const base = kit ?? {};
  const over = isPlainObject(overrides) ? overrides : {};

  const kitName = cleanText(base.name, 200);
  const usableKitName = kitName !== null && kitName !== DEFAULT_BRAND_KIT_VALUES.name ? kitName : null;
  const name = cleanText(ownValue(over, "name"), 200) ?? usableKitName ?? cleanText(fallbackName, 200) ?? "";

  const logo = safeLogoUrl(ownValue(over, "logo_url")) ?? safeLogoUrl(base.logo_url) ?? "";

  const primary = safeHexColor(ownValue(over, "primary_color"), safeHexColor(base.primary_color, DEFAULT_BRAND_KIT_VALUES.primary_color));
  const accent = safeHexColor(ownValue(over, "accent_color"), safeHexColor(base.accent_color, DEFAULT_BRAND_KIT_VALUES.accent_color));
  const text = safeHexColor(ownValue(over, "text_color"), safeHexColor(base.text_color, DEFAULT_BRAND_KIT_VALUES.text_color));

  const overrideFont = ownValue(over, "font_family");
  const isValidFont = (v: unknown): v is string => typeof v === "string" && (isAllowedFontFamily(v) || isValidCustomFontFamily(v));
  const font: string =
    isValidFont(overrideFont)
      ? overrideFont
      : isValidFont(base.font_family)
        ? base.font_family
        : DEFAULT_BRAND_KIT_VALUES.font_family;

  const footer = cleanText(ownValue(over, "footer_text"), 500) ?? cleanText(base.footer_text, 500) ?? "";

  return {
    name,
    logo_url: logo,
    has_logo: logo.length > 0,
    primary_color: primary,
    accent_color: accent,
    text_color: text,
    font_family: font,
    font_stack: safeFontStack(font),
    font_css_url: isAllowedFontFamily(font) ? googleFontsHref([font]) : "",
    footer_text: footer
  };
}

/* ------------------------------------------------------------------ */
/* Value helpers                                                       */
/* ------------------------------------------------------------------ */

function getOwn(container: unknown, key: string): unknown {
  if (BLOCKED_SEGMENTS.has(key.toLowerCase())) {
    return undefined;
  }
  if (Array.isArray(container)) {
    if (key === "length") {
      return container.length;
    }
    if (/^\d+$/.test(key)) {
      return container[Number(key)];
    }
    return undefined;
  }
  if (typeof container === "string" && key === "length") {
    return container.length;
  }
  if (container !== null && typeof container === "object") {
    return Object.prototype.hasOwnProperty.call(container, key) ? (container as Record<string, unknown>)[key] : undefined;
  }
  return undefined;
}

function hasOwn(container: unknown, key: string): boolean {
  if (BLOCKED_SEGMENTS.has(key.toLowerCase())) {
    return false;
  }
  if (Array.isArray(container)) {
    return key === "length" || (/^\d+$/.test(key) && Number(key) < container.length);
  }
  if (container !== null && typeof container === "object") {
    return Object.prototype.hasOwnProperty.call(container, key);
  }
  return false;
}

function resolveSegments(start: unknown, segments: readonly string[]): unknown {
  let current: unknown = start;
  for (const segment of segments) {
    if (current === null || current === undefined) {
      return undefined;
    }
    current = getOwn(current, segment);
  }
  return current;
}

/** Handlebars-style truthiness: empty arrays are falsy, objects are truthy. */
export function isTruthy(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (typeof value === "number") {
    return value !== 0 && !Number.isNaN(value);
  }
  return Boolean(value);
}

function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return true;
  }
  if (typeof value === "string") {
    return value.trim().length === 0;
  }
  if (typeof value === "number") {
    return Number.isNaN(value);
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  return false;
}

function stringify(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }
  if (typeof value === "boolean" || typeof value === "bigint") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item === null || ["string", "number", "boolean"].includes(typeof item))
      .map((item) => stringify(item))
      .join(", ");
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString();
  }
  return "";
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const cleaned = value.trim().replace(/[\s,_]/g, "");
    if (/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(cleaned)) {
      const parsed = Number(cleaned);
      return Number.isFinite(parsed) ? parsed : null;
    }
  }
  return null;
}

const FORMATTER_CACHE_LIMIT = 128;
const NUMBER_FORMATTERS = new Map<string, Intl.NumberFormat>();
const DATE_FORMATTERS = new Map<string, Intl.DateTimeFormat>();

function cacheFormatter<T>(cache: Map<string, T>, key: string, create: () => T): T {
  const existing = cache.get(key);
  if (existing !== undefined) {
    return existing;
  }
  const created = create();
  cache.set(key, created);
  if (cache.size > FORMATTER_CACHE_LIMIT) {
    const oldest = cache.keys().next();
    if (oldest.done !== true) {
      cache.delete(oldest.value);
    }
  }
  return created;
}

function safeLocale(value: unknown, fallback: string): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 35) {
    return fallback;
  }
  try {
    const canonical = Intl.getCanonicalLocales(value.trim());
    return canonical[0] ?? fallback;
  } catch {
    return fallback;
  }
}

function safeTimeZone(value: unknown, fallback: string): string {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 64) {
    return fallback;
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value.trim() });
    return value.trim();
  } catch {
    return fallback;
  }
}

/** Formats an amount as currency. Never throws. */
export function formatCurrency(amount: unknown, currencyCode: unknown = "USD", locale: unknown = "en-US"): string {
  const value = toNumber(amount);
  if (value === null) {
    return stringify(amount);
  }
  const code = typeof currencyCode === "string" && /^[A-Za-z]{3}$/.test(currencyCode.trim()) ? currencyCode.trim().toUpperCase() : "USD";
  const resolvedLocale = safeLocale(locale, "en-US");
  try {
    const formatter = cacheFormatter(NUMBER_FORMATTERS, `currency|${resolvedLocale}|${code}`, () =>
      new Intl.NumberFormat(resolvedLocale, { style: "currency", currency: code })
    );
    return formatter.format(value);
  } catch {
    return `${code} ${value.toFixed(2)}`;
  }
}

/** Formats a number with fixed decimals using locale grouping. Never throws. */
export function formatNumber(value: unknown, decimals: unknown = undefined, locale: unknown = "en-US"): string {
  const numeric = toNumber(value);
  if (numeric === null) {
    return stringify(value);
  }
  const digits = typeof decimals === "number" && Number.isInteger(decimals) && decimals >= 0 && decimals <= 10 ? decimals : null;
  const resolvedLocale = safeLocale(locale, "en-US");
  const formatter = cacheFormatter(NUMBER_FORMATTERS, `number|${resolvedLocale}|${digits ?? "auto"}`, () =>
    digits === null
      ? new Intl.NumberFormat(resolvedLocale, { maximumFractionDigits: 3 })
      : new Intl.NumberFormat(resolvedLocale, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  );
  return formatter.format(numeric);
}

export type DateFormatPreset = "short" | "medium" | "long" | "full" | "iso" | "datetime" | "time" | "month-year" | "year";

function parseDateValue(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    const ms = Math.abs(value) < 1e11 ? value * 1000 : value;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0 || trimmed.length > 64) {
      return null;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const date = new Date(`${trimmed}T00:00:00.000Z`);
      return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== trimmed ? null : date;
    }
    if (/^\d{4}-\d{2}-\d{2}[T ][\d:.]+(?:Z|[+-]\d{2}:?\d{2})?$/i.test(trimmed)) {
      const datePart = trimmed.slice(0, 10);
      const calendarDate = new Date(`${datePart}T00:00:00.000Z`);
      if (Number.isNaN(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== datePart) return null;
      const date = new Date(trimmed.replace(" ", "T"));
      return Number.isNaN(date.getTime()) ? null : date;
    }
    if (/^\d{10,13}$/.test(trimmed)) {
      return parseDateValue(Number(trimmed));
    }
    const parsed = Date.parse(trimmed);
    return Number.isNaN(parsed) ? null : new Date(parsed);
  }
  return null;
}

/** Formats an ISO date / timestamp. Deterministic (UTC by default). Never throws. */
export function formatDate(value: unknown, preset: unknown = "medium", locale: unknown = "en-US", timeZone: unknown = "UTC"): string {
  const date = parseDateValue(value);
  if (date === null) {
    return stringify(value);
  }
  const zone = safeTimeZone(timeZone, "UTC");
  const resolvedLocale = safeLocale(locale, "en-US");
  const name = typeof preset === "string" ? preset.trim().toLowerCase() : "medium";

  if (name === "iso") {
    if (zone === "UTC") {
      return date.toISOString().slice(0, 10);
    }
    const parts = cacheFormatter(DATE_FORMATTERS, `iso|${zone}`, () =>
      new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" })
    );
    return parts.format(date);
  }

  const optionsByPreset: Record<string, Intl.DateTimeFormatOptions> = {
    short: { year: "numeric", month: "2-digit", day: "2-digit" },
    medium: { year: "numeric", month: "short", day: "numeric" },
    long: { year: "numeric", month: "long", day: "numeric" },
    full: { weekday: "long", year: "numeric", month: "long", day: "numeric" },
    datetime: { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" },
    time: { hour: "numeric", minute: "2-digit" },
    "month-year": { year: "numeric", month: "long" },
    year: { year: "numeric" }
  };
  const selected = optionsByPreset[name] ?? optionsByPreset["medium"] ?? {};
  const presetKey = optionsByPreset[name] === undefined ? "medium" : name;
  const formatter = cacheFormatter(DATE_FORMATTERS, `${presetKey}|${resolvedLocale}|${zone}`, () =>
    new Intl.DateTimeFormat(resolvedLocale, { ...selected, timeZone: zone })
  );
  return formatter.format(date);
}

/* ------------------------------------------------------------------ */
/* Renderer                                                            */
/* ------------------------------------------------------------------ */

export interface CompileOptions {
  /** Brand Kit used for {{brand.*}} values. */
  brandKit?: BrandKitLike | null | undefined;
  /** Name used for {{brand.name}} when the kit has no usable name. */
  brandFallbackName?: string | null | undefined;
  /** "css" escapes every interpolation for a stylesheet context. */
  mode?: "html" | "css" | undefined;
  /** Max items rendered per {{#each}} (default 500). */
  maxLoopItems?: number | undefined;
  /** Max output characters (default 4,000,000). */
  maxOutputLength?: number | undefined;
  /** Default locale for currency/date/number helpers (default en-US). */
  locale?: string | undefined;
  /** Default time zone for the date helper (default UTC). */
  timeZone?: string | undefined;
  /** Receives non-fatal warnings (truncated loops, failed QR codes ...). */
  onWarning?: ((warning: CompileWarning) => void) | undefined;
}

interface Frame {
  value: unknown;
  index: number | null;
  key: string | null;
  first: boolean;
  last: boolean;
}

interface RenderState {
  out: string[];
  length: number;
  iterations: number;
  qrCount: number;
  barcodeCount: number;
  chartCount: number;
  maxLoopItems: number;
  maxOutputLength: number;
  locale: string;
  timeZone: string;
  cssMode: boolean;
  warn: (code: CompileWarningCode, message: string) => void;
}

type HelperResult = { raw: true; value: string } | { raw: false; value: unknown };

function emit(state: RenderState, text: string): void {
  if (text.length === 0) {
    return;
  }
  state.length += text.length;
  if (state.length > state.maxOutputLength) {
    throw new TemplateRenderError("OUTPUT_TOO_LARGE", `Rendered template exceeds ${state.maxOutputLength} characters.`);
  }
  state.out.push(text);
}

function lookupPath(path: PathRef, frames: readonly Frame[]): unknown {
  if (path.special !== null) {
    let seen = 0;
    for (let i = frames.length - 1; i >= 0; i--) {
      const frame = frames[i];
      if (frame === undefined || frame.index === null) {
        continue;
      }
      if (seen < path.parentDepth) {
        seen++;
        continue;
      }
      switch (path.special) {
        case "index":
          return frame.index;
        case "number":
          return frame.index + 1;
        case "first":
          return frame.first;
        case "last":
          return frame.last;
        case "key":
          return frame.key ?? frame.index;
        default:
          return undefined;
      }
    }
    return undefined;
  }

  if (path.root) {
    return resolveSegments(frames[0]?.value, path.segments);
  }

  if (path.isThis || path.parentDepth > 0) {
    const frame = frames[frames.length - 1 - path.parentDepth];
    return frame === undefined ? undefined : resolveSegments(frame.value, path.segments);
  }

  const head = path.segments[0];
  if (head === undefined) {
    return frames[frames.length - 1]?.value;
  }
  for (let i = frames.length - 1; i >= 0; i--) {
    const frame = frames[i];
    if (frame !== undefined && hasOwn(frame.value, head)) {
      return resolveSegments(frame.value, path.segments);
    }
  }
  return undefined;
}

function evaluateOperand(operand: Operand, frames: readonly Frame[]): unknown {
  return operand.type === "literal" ? operand.value : lookupPath(operand.path, frames);
}

function hashValue(expression: { hash: Map<string, Operand> }, key: string, frames: readonly Frame[]): unknown {
  const operand = expression.hash.get(key);
  return operand === undefined ? undefined : evaluateOperand(operand, frames);
}

function runHelper(
  expression: { name: HelperName; args: Operand[]; hash: Map<string, Operand> },
  frames: readonly Frame[],
  state: RenderState
): HelperResult {
  const arg = (index: number): unknown => {
    const operand = expression.args[index];
    return operand === undefined ? undefined : evaluateOperand(operand, frames);
  };

  switch (expression.name) {
    case "qr": {
      if (state.cssMode) {
        return { raw: false, value: "" };
      }
      state.qrCount++;
      if (state.qrCount > COMPILER_LIMITS.maxQrCodes) {
        throw new TemplateRenderError("TOO_MANY_QR_CODES", `A template may render at most ${COMPILER_LIMITS.maxQrCodes} QR codes.`);
      }
      const sizeValue = toNumber(hashValue(expression, "size", frames) ?? arg(1));
      const marginValue = toNumber(hashValue(expression, "margin", frames));
      const dark = hashValue(expression, "dark", frames);
      const light = hashValue(expression, "light", frames);
      const title = hashValue(expression, "title", frames);
      const result = safeRenderQrSvg(arg(0), {
        size: sizeValue ?? undefined,
        margin: marginValue ?? undefined,
        errorCorrectionLevel: parseQrErrorCorrectionLevel(hashValue(expression, "ecl", frames), "M"),
        dark: typeof dark === "string" ? dark : undefined,
        light: typeof light === "string" ? light : undefined,
        title: typeof title === "string" ? title : undefined
      });
      if (!result.ok) {
        state.warn("QR_FAILED", result.error ?? "QR code could not be generated.");
      }
      return { raw: true, value: result.svg };
    }
    case "barcode": {
      if (state.cssMode) return { raw: false, value: "" };
      state.barcodeCount++;
      if (state.barcodeCount > COMPILER_LIMITS.maxQrCodes) {
        throw new TemplateRenderError("TOO_MANY_QR_CODES", `A template may render at most ${COMPILER_LIMITS.maxQrCodes} barcodes.`);
      }
      return { raw: true, value: barcodeSvg(arg(0), arg(1) ?? "code39") };
    }
    case "chart": {
      if (state.cssMode) return { raw: false, value: "" };
      state.chartCount++;
      if (state.chartCount > COMPILER_LIMITS.maxQrCodes) {
        throw new TemplateRenderError("TOO_MANY_QR_CODES", `A template may render at most ${COMPILER_LIMITS.maxQrCodes} charts.`);
      }
      return { raw: true, value: barChartSvg(arg(0) ?? hashValue(expression, "data", frames), hashValue(expression, "type", frames) ?? arg(1) ?? "bar", hashValue(expression, "color", frames)) };
    }
    case "currency": {
      const amount = arg(0);
      if (toNumber(amount) === null && !isEmptyValue(amount)) {
        state.warn("INVALID_CURRENCY", `Value "${stringify(amount).slice(0, 40)}" is not a number.`);
      }
      const code = arg(1) ?? hashValue(expression, "code", frames) ?? "USD";
      const locale = hashValue(expression, "locale", frames) ?? state.locale;
      return { raw: false, value: isEmptyValue(amount) ? "" : formatCurrency(amount, code, locale) };
    }
    case "date": {
      const value = arg(0);
      if (!isEmptyValue(value) && parseDateValue(value) === null) {
        state.warn("INVALID_DATE", `Value "${stringify(value).slice(0, 40)}" is not a valid date.`);
      }
      const preset = arg(1) ?? hashValue(expression, "format", frames) ?? "medium";
      const locale = hashValue(expression, "locale", frames) ?? state.locale;
      const timeZone = hashValue(expression, "timezone", frames) ?? state.timeZone;
      return { raw: false, value: isEmptyValue(value) ? "" : formatDate(value, preset, locale, timeZone) };
    }
    case "default": {
      const value = arg(0);
      return { raw: false, value: isEmptyValue(value) ? arg(1) : value };
    }
    case "number": {
      const value = arg(0);
      if (!isEmptyValue(value) && toNumber(value) === null) {
        state.warn("INVALID_NUMBER", `Value "${stringify(value).slice(0, 40)}" is not a number.`);
      }
      const decimals = toNumber(arg(1) ?? hashValue(expression, "decimals", frames));
      const locale = hashValue(expression, "locale", frames) ?? state.locale;
      return { raw: false, value: isEmptyValue(value) ? "" : formatNumber(value, decimals ?? undefined, locale) };
    }
    case "upper":
      return { raw: false, value: stringify(arg(0)).toUpperCase() };
    case "lower":
      return { raw: false, value: stringify(arg(0)).toLowerCase() };
    case "markdown": {
      if (state.cssMode) return { raw: false, value: "" };
      const rawText = stringify(arg(0));
      if (!rawText.trim()) return { raw: true, value: "" };
      const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      const inline = (s: string): string => {
        const tokens: string[] = [];
        const hold = (htmlSnippet: string): string => {
          const idx = tokens.push(htmlSnippet) - 1;
          return `\u0000M${idx}\u0000`;
        };
        const protectedText = esc(s)
          .replace(/`([^`]+)`/g, (_m, code: string) => hold(`<code>${code}</code>`))
          .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, label: string, url: string) =>
            hold(`<a href="${url}">${label}</a>`)
          );
        return protectedText
          .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
          .replace(/\*([^*]+)\*/g, "<em>$1</em>")
          .replace(/\u0000M(\d+)\u0000/g, (_m, idx: string) => tokens[Number(idx)] ?? "");
      };
      const blocks = rawText.replace(/\r\n?/g, "\n").split(/\n{2,}/);
      const html = blocks
        .map((blk) => {
          const lines = blk.split("\n");
          if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
            return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ""))}</li>`).join("")}</ul>`;
          }
          const h = blk.match(/^(#{1,3})\s+(.+)$/);
          if (h && h[1] && h[2]) {
            const lvl = h[1].length;
            return `<h${lvl}>${inline(h[2])}</h${lvl}>`;
          }
          return `<p>${lines.map(inline).join("<br/>")}</p>`;
        })
        .join("");
      return { raw: true, value: html };
    }
    case "add": {
      const nums = expression.args.map((_, idx) => toNumber(arg(idx)) ?? 0);
      return { raw: false, value: nums.reduce((a, b) => a + b, 0) };
    }
    case "sub":
      return { raw: false, value: (toNumber(arg(0)) ?? 0) - (toNumber(arg(1)) ?? 0) };
    case "mul": {
      const nums = expression.args.map((_, idx) => toNumber(arg(idx)) ?? 0);
      return { raw: false, value: nums.length === 0 ? 0 : nums.reduce((a, b) => a * b, 1) };
    }
    case "div": {
      const denom = toNumber(arg(1)) ?? 0;
      return { raw: false, value: denom === 0 ? 0 : (toNumber(arg(0)) ?? 0) / denom };
    }
    case "round": {
      const n = toNumber(arg(0)) ?? 0;
      const d = Math.max(0, Math.min(8, Math.trunc(toNumber(arg(1)) ?? 0)));
      const factor = 10 ** d;
      return { raw: false, value: Math.round(n * factor) / factor };
    }
    case "pct": {
      const part = toNumber(arg(0)) ?? 0;
      const total = toNumber(arg(1)) ?? 0;
      return { raw: false, value: total === 0 ? 0 : Math.round((part / total) * 1000) / 10 };
    }
    case "eq":
      return { raw: false, value: arg(0) === arg(1) };
    case "ne":
      return { raw: false, value: arg(0) !== arg(1) };
    case "gt":
      return { raw: false, value: (toNumber(arg(0)) ?? 0) > (toNumber(arg(1)) ?? 0) };
    case "lt":
      return { raw: false, value: (toNumber(arg(0)) ?? 0) < (toNumber(arg(1)) ?? 0) };
    case "gte":
      return { raw: false, value: (toNumber(arg(0)) ?? 0) >= (toNumber(arg(1)) ?? 0) };
    case "lte":
      return { raw: false, value: (toNumber(arg(0)) ?? 0) <= (toNumber(arg(1)) ?? 0) };
    case "and":
      return { raw: false, value: expression.args.every((_, idx) => isTruthy(arg(idx))) };
    case "or":
      return { raw: false, value: expression.args.some((_, idx) => isTruthy(arg(idx))) };
    case "not":
      return { raw: false, value: !isTruthy(arg(0)) };
    case "truncate": {
      const str = stringify(arg(0));
      const max = Math.max(1, Math.trunc(toNumber(arg(1)) ?? 80));
      return { raw: false, value: str.length > max ? `${str.slice(0, max - 1)}…` : str };
    }
    case "initials": {
      const words = stringify(arg(0)).trim().split(/\s+/).filter(Boolean);
      return { raw: false, value: words.slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("") };
    }
    case "coalesce": {
      for (let idx = 0; idx < expression.args.length; idx++) {
        const v = arg(idx);
        if (!isEmptyValue(v)) return { raw: false, value: v };
      }
      return { raw: false, value: "" };
    }
    default:
      return { raw: false, value: "" };
  }
}

function evaluateExpression(expression: Expression, frames: readonly Frame[], state: RenderState): HelperResult {
  if (expression.kind === "operand") {
    return { raw: false, value: evaluateOperand(expression.operand, frames) };
  }
  return runHelper(expression, frames, state);
}

function renderNodes(nodes: readonly TemplateNode[], frames: Frame[], state: RenderState): void {
  for (const node of nodes) {
    switch (node.type) {
      case "text":
        emit(state, node.value);
        break;
      case "output": {
        const result = evaluateExpression(node.expression, frames, state);
        if (result.raw) {
          emit(state, result.value);
        } else if (state.cssMode || node.cssContext) {
          emit(state, escapeCssValue(stringify(result.value)));
        } else {
          emit(state, escapeHtml(stringify(result.value)));
        }
        break;
      }
      case "if": {
        const value = evaluateExpression(node.condition, frames, state).value;
        const truthy = isTruthy(value);
        renderNodes(truthy !== node.negate ? node.body : node.inverse, frames, state);
        break;
      }
      case "each": {
        const target = lookupPath(node.target, frames);
        let entries: Array<{ value: unknown; key: string | null }> = [];
        if (Array.isArray(target)) {
          entries = target.map((value) => ({ value, key: null }));
        } else if (isPlainObject(target)) {
          entries = Object.keys(target)
            .filter((key) => !BLOCKED_SEGMENTS.has(key.toLowerCase()))
            .map((key) => ({ value: target[key], key }));
        }
        if (entries.length === 0) {
          renderNodes(node.inverse, frames, state);
          break;
        }
        if (entries.length > state.maxLoopItems) {
          state.warn("LOOP_TRUNCATED", `{{#each ${node.target.raw}}} truncated from ${entries.length} to ${state.maxLoopItems} items.`);
          entries = entries.slice(0, state.maxLoopItems);
        }
        const count = entries.length;
        entries.forEach((entry, index) => {
          state.iterations++;
          if (state.iterations > COMPILER_LIMITS.maxTotalIterations) {
            throw new TemplateRenderError("TOO_MANY_ITERATIONS", `Template loops exceed ${COMPILER_LIMITS.maxTotalIterations} total iterations.`);
          }
          frames.push({ value: entry.value, index, key: entry.key, first: index === 0, last: index === count - 1 });
          try {
            renderNodes(node.body, frames, state);
          } finally {
            frames.pop();
          }
        });
        break;
      }
      default:
        break;
    }
  }
}

/**
 * Builds the root data object for a render: user data plus the validated
 * {{brand.*}} context.
 */
export function buildTemplateContext(
  data: Record<string, unknown> | null | undefined,
  brandKit?: BrandKitLike | null,
  brandFallbackName?: string | null
): Record<string, unknown> {
  const context: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  const source = isPlainObject(data) ? data : {};
  for (const key of Object.keys(source)) {
    if (!BLOCKED_SEGMENTS.has(key.toLowerCase())) {
      context[key] = source[key];
    }
  }
  context["brand"] = resolveBrandContext(brandKit ?? null, ownValue(source, "brand"), brandFallbackName ?? null);
  return context;
}

/**
 * Compiles a template string against data. Output is HTML-escaped (or
 * CSS-escaped inside <style> blocks / when mode === "css").
 *
 * @throws TemplateSyntaxError for invalid templates.
 * @throws TemplateRenderError when safety limits are exceeded.
 */
export function compileTemplate(
  source: string,
  data: Record<string, unknown> | null | undefined = {},
  options: CompileOptions = {}
): string {
  if (typeof source !== "string" || source.length === 0) {
    return "";
  }
  const parsed = parseTemplateSource(source);
  const warnings = options.onWarning;
  const state: RenderState = {
    out: [],
    length: 0,
    iterations: 0,
    qrCount: 0,
    barcodeCount: 0,
    chartCount: 0,
    maxLoopItems: Math.max(1, Math.min(options.maxLoopItems ?? COMPILER_LIMITS.maxLoopItems, COMPILER_LIMITS.maxLoopItems)),
    maxOutputLength: Math.max(1024, options.maxOutputLength ?? COMPILER_LIMITS.maxOutputLength),
    locale: safeLocale(options.locale, "en-US"),
    timeZone: safeTimeZone(options.timeZone, "UTC"),
    cssMode: options.mode === "css",
    warn: (code, message) => {
      if (warnings !== undefined) {
        warnings({ code, message });
      }
    }
  };
  const context = buildTemplateContext(data, options.brandKit, options.brandFallbackName);
  renderNodes(parsed.nodes, [{ value: context, index: null, key: null, first: false, last: false }], state);
  return state.out.join("");
}

/* ------------------------------------------------------------------ */
/* Full render document                                                */
/* ------------------------------------------------------------------ */

export interface RenderDocumentInput {
  html: string;
  css?: string | undefined;
  data?: Record<string, unknown> | null | undefined;
  brandKit?: BrandKitLike | null | undefined;
  brandFallbackName?: string | null | undefined;
  kind?: TemplateKind | undefined;
  width?: number | undefined;
  height?: number | undefined;
  title?: string | undefined;
  lang?: string | undefined;
  locale?: string | undefined;
  timeZone?: string | undefined;
  /** Adds the public-demo preview ribbon. */
  previewRibbon?: boolean | undefined;
  /** Sanitize compiled HTML/CSS (default true). */
  sanitize?: boolean | undefined;
  /** Optional trusted @font-face CSS for custom workspace .woff2 fonts. */
  customFontFaceCss?: string | undefined;
  /**
   * Native design size of an image template. When it differs from `width` and
   * `height` (Smart Resize: Feed, Story, LinkedIn, OG), the design is scaled to
   * fit and its fluid layout reflows into the remaining space instead of being
   * cropped. Ignored for PDFs and for ad-hoc HTML.
   */
  nativeWidth?: number | undefined;
  nativeHeight?: number | undefined;
}

export interface RenderDocumentResult {
  html: string;
  warnings: CompileWarning[];
}

function previewRibbonMarkup(): string {
  return (
    `<div class="rc-preview-ribbon" aria-hidden="true">${escapeHtml(BRAND.previewRibbonText)}</div>` +
    "<style>.rc-preview-ribbon{position:fixed;top:22px;right:-58px;z-index:2147483647;transform:rotate(45deg);" +
    "width:240px;padding:6px 0;text-align:center;font:600 11px/1.2 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
    "letter-spacing:.04em;color:#ffffff;background:rgba(15,23,42,.82);box-shadow:0 2px 8px rgba(0,0,0,.25);pointer-events:none}</style>"
  );
}

function baseStyles(
  brand: BrandContext,
  kind: TemplateKind | undefined,
  width: number | undefined,
  height: number | undefined,
  nativeWidth?: number | undefined,
  nativeHeight?: number | undefined
): string {
  const rules = [
    `:root{--rc-primary:${brand.primary_color};--rc-accent:${brand.accent_color};--rc-text:${brand.text_color};--rc-font:${brand.font_stack}}`,
    "*,*::before,*::after{box-sizing:border-box}",
    "html,body{margin:0;padding:0}",
    "body{font-family:var(--rc-font);color:var(--rc-text);-webkit-print-color-adjust:exact;print-color-adjust:exact;" +
      "text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}",
    "img,svg{max-width:100%}",
    ".rc-qr{display:inline-block;vertical-align:middle}"
  ];
  if (kind === "image" && width !== undefined && height !== undefined && width > 0 && height > 0) {
    const w = Math.min(Math.round(width), RENDER_LIMITS.maxViewportWidth);
    const h = Math.min(Math.round(height), RENDER_LIMITS.maxViewportHeight);
    rules.push(`html,body{width:${w}px;height:${h}px;overflow:hidden}`);
    if (
      nativeWidth !== undefined && nativeHeight !== undefined && nativeWidth > 0 && nativeHeight > 0 &&
      (Math.round(nativeWidth) !== w || Math.round(nativeHeight) !== h)
    ) {
      // Contain-fit: the whole design stays visible. The stage is (w/s) x (h/s) design
      // pixels, so a fluid layout (width/height 100%) reflows into the extra space.
      const scale = Math.min(w / nativeWidth, h / nativeHeight);
      const round = (value: number): number => Math.round(value * 100) / 100;
      rules.push(
        `html{width:${w}px!important;height:${h}px!important;overflow:hidden!important}` +
          `body{zoom:${Math.round(scale * 10000) / 10000}!important;width:${round(w / scale)}px!important;height:${round(h / scale)}px!important;overflow:hidden!important}`
      );
    }
  }
  return rules.join("\n");
}

function safeLang(value: string | undefined): string {
  return typeof value === "string" && /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(value) ? value : "en";
}

function hoistBodyFontLinks(bodyHtml: string, existingHeadHtml: string): { headLinks: string; bodyHtml: string } {
  const seen = new Set<string>();
  const hrefRegex = /\bhref="([^"]+)"/i;
  for (const match of existingHeadHtml.matchAll(/<link\b[^>]*>/gi)) {
    const href = hrefRegex.exec(match[0])?.[1];
    if (href !== undefined) seen.add(href.replace(/&amp;/g, "&"));
  }
  const hoisted: string[] = [];
  const cleaned = bodyHtml.replace(/<link\b[^>]*>\s*/gi, (tag) => {
    const href = hrefRegex.exec(tag)?.[1]?.replace(/&amp;/g, "&");
    if (href === undefined) return tag;
    if (!seen.has(href)) {
      seen.add(href);
      hoisted.push(tag.trim());
    }
    return "";
  });
  return { headLinks: hoisted.length > 0 ? `${hoisted.join("\n")}\n` : "", bodyHtml: cleaned };
}

/**
 * Compiles template HTML + CSS, sanitizes the result and returns a complete,
 * self-contained HTML document ready for Browser Run.
 */
export function buildRenderDocument(input: RenderDocumentInput): RenderDocumentResult {
  const warnings: CompileWarning[] = [];
  const options: CompileOptions = {
    brandKit: input.brandKit,
    brandFallbackName: input.brandFallbackName,
    locale: input.locale,
    timeZone: input.timeZone,
    onWarning: (warning) => {
      if (warnings.length < 50) {
        warnings.push(warning);
      }
    }
  };
  const brand = resolveBrandContext(input.brandKit ?? null, isPlainObject(input.data) ? ownValue(input.data, "brand") : undefined, input.brandFallbackName ?? null);

  const compiledHtml = compileTemplate(input.html, input.data ?? {}, { ...options, mode: "html" });
  const compiledCss = compileTemplate(input.css ?? "", input.data ?? {}, { ...options, mode: "css" });

  const shouldSanitize = input.sanitize !== false;
  const bodyHtml = shouldSanitize ? sanitizeHtml(compiledHtml) : compiledHtml;
  const templateCss = shouldSanitize ? sanitizeCss(compiledCss) : compiledCss;

  const customFontCss = typeof input.customFontFaceCss === "string" && input.customFontFaceCss.length > 0
    ? `<style id="rc-custom-font">${input.customFontFaceCss}</style>\n`
    : "";
  const fontHead = isAllowedFontFamily(brand.font_family)
    ? `${googleFontsLinkTags([brand.font_family])}\n`
    : customFontCss;
  const headExtras =
    fontHead +
    `<style id="rc-base">${baseStyles(brand, input.kind, input.width, input.height, input.nativeWidth, input.nativeHeight)}</style>\n` +
    (templateCss.length > 0 ? `<style id="rc-template">${templateCss}</style>\n` : "");
  const ribbon = input.previewRibbon === true ? previewRibbonMarkup() : "";

  let documentHtml: string;
  if (/<html[\s>]/i.test(bodyHtml)) {
    let doc = bodyHtml;
    const metaCharset = /<meta\s+charset=/i.test(doc) ? "" : '<meta charset="utf-8">\n';
    if (/<\/head\s*>/i.test(doc)) {
      doc = doc.replace(/<head(\s[^>]*)?>/i, (match) => `${match}\n${metaCharset}`);
      doc = doc.replace(/<\/head\s*>/i, `${headExtras}</head>`);
    } else {
      doc = doc.replace(/<html(\s[^>]*)?>/i, (match) => `${match}\n<head>\n${metaCharset}${headExtras}</head>`);
    }
    if (ribbon.length > 0) {
      doc = /<\/body\s*>/i.test(doc) ? doc.replace(/<\/body\s*>/i, `${ribbon}</body>`) : `${doc}${ribbon}`;
    }
    documentHtml = /^\s*<!doctype/i.test(doc) ? doc : `<!DOCTYPE html>\n${doc}`;
  } else {
    const title = escapeHtml(input.title ?? brand.name ?? BRAND.name);
    const hoisted = hoistBodyFontLinks(bodyHtml, fontHead);
    documentHtml =
      `<!DOCTYPE html>\n<html lang="${safeLang(input.lang)}">\n<head>\n<meta charset="utf-8">\n` +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      `<title>${title.length > 0 ? title : escapeHtml(BRAND.name)}</title>\n` +
      hoisted.headLinks +
      headExtras +
      `</head>\n<body>\n${hoisted.bodyHtml}\n${ribbon}</body>\n</html>\n`;
  }
  return { html: documentHtml, warnings };
}

/* ------------------------------------------------------------------ */
/* Free-plan watermark                                                 */
/* ------------------------------------------------------------------ */

/** Text of the badge added to renders on plans with `watermark: true`. */
export const WATERMARK_TEXT = `Made with ${BRAND.name}`;

/** Attribute that marks the badge element (used by tests and tooling). */
export const WATERMARK_ATTRIBUTE = "data-rc-badge";

/** 32-bit FNV-1a hash as 8 hex characters (deterministic, not cryptographic). */
function fnv1aHex(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** True when `html` already carries the plan watermark. */
export function hasRenderWatermark(html: string): boolean {
  return html.includes(`${WATERMARK_ATTRIBUTE}="1"`);
}

/**
 * Adds the "Made with RenderStamp" badge to a complete render document.
 *
 * - The badge is fixed to the bottom-right corner, so Chromium repeats it on
 *   every PDF page and keeps it inside the viewport of image renders.
 * - Its id is derived from the document itself and doubled in the selector,
 *   and the style block is the last thing in <body>, so template CSS cannot
 *   hide it by targeting a known id or class with !important.
 * - Deterministic: the same input always gives the same output, so render
 *   caching keeps working (and free/paid documents never share a cache key).
 * - Idempotent: a document that already has the badge is returned unchanged.
 */
export function applyRenderWatermark(html: string): string {
  if (hasRenderWatermark(html)) {
    return html;
  }
  const id = `rcwm-${fnv1aHex(html)}`;
  const selector = `html body div#${id}#${id}`;
  const css =
    `${selector}{all:initial!important;position:fixed!important;right:10px!important;bottom:10px!important;left:auto!important;top:auto!important;` +
    "z-index:2147483647!important;display:block!important;visibility:visible!important;opacity:.94!important;transform:none!important;" +
    "clip-path:none!important;filter:none!important;margin:0!important;padding:4px 9px!important;border-radius:999px!important;" +
    "background:rgba(15,23,42,.86)!important;color:#ffffff!important;font:600 10px/1.3 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif!important;" +
    "letter-spacing:.02em!important;white-space:nowrap!important;pointer-events:none!important;box-shadow:0 1px 4px rgba(0,0,0,.25)!important;" +
    "-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;width:auto!important;height:auto!important;max-width:none!important}" +
    `${selector}::before,${selector}::after{content:none!important;display:none!important}`;
  const badge =
    `<div id="${id}" ${WATERMARK_ATTRIBUTE}="1" aria-hidden="true">${escapeHtml(`${WATERMARK_TEXT} \u00b7 ${BRAND.domain}`)}</div>` +
    `<style id="${id}-style">${css}</style>`;
  const lower = html.toLowerCase();
  const closing = lower.lastIndexOf("</body");
  if (closing === -1) {
    return `${html}${badge}`;
  }
  return `${html.slice(0, closing)}${badge}${html.slice(closing)}`;
}

/* ------------------------------------------------------------------ */
/* Variables schema extraction                                         */
/* ------------------------------------------------------------------ */

type VarKind = "unknown" | "string" | "number" | "boolean" | "array" | "object";

interface VarInfo {
  kind: VarKind;
  children: Map<string, VarInfo>;
  item: VarInfo | null;
  required: boolean;
  usedAsValue: boolean;
  usedInCondition: boolean;
  numberHint: boolean;
  dateHint: boolean;
  urlHint: boolean;
  defaultValue: string | null;
}

function newVar(): VarInfo {
  return {
    kind: "unknown",
    children: new Map(),
    item: null,
    required: false,
    usedAsValue: false,
    usedInCondition: false,
    numberHint: false,
    dateHint: false,
    urlHint: false,
    defaultValue: null
  };
}

function ensureObject(info: VarInfo): void {
  if (info.kind === "unknown" || info.kind === "string" || info.kind === "number" || info.kind === "boolean") {
    info.kind = "object";
  }
}

function childOf(parent: VarInfo, key: string): VarInfo {
  if (parent.kind === "array") {
    if (parent.item === null) {
      parent.item = newVar();
    }
    return childOf(parent.item, key);
  }
  ensureObject(parent);
  let child = parent.children.get(key);
  if (child === undefined) {
    child = newVar();
    parent.children.set(key, child);
  }
  return child;
}

interface ExtractScope {
  target: VarInfo;
}

export interface ExtractSchemaOptions {
  /** Sample data used to infer exact types (overrides name heuristics). */
  sampleData?: Record<string, unknown> | null | undefined;
  /** Include brand.* variables (default false: they come from the Brand Kit). */
  includeBrand?: boolean | undefined;
}

function resolveVar(path: PathRef, scopes: readonly ExtractScope[], root: VarInfo, includeBrand: boolean): VarInfo | null {
  if (path.special !== null) {
    return null;
  }
  let base: VarInfo;
  if (path.root) {
    base = root;
  } else if (path.parentDepth > 0) {
    const index = scopes.length - 1 - path.parentDepth;
    if (index < -1) {
      return null;
    }
    const scope = index === -1 ? undefined : scopes[index];
    base = scope === undefined ? root : scope.target;
  } else {
    const scope = scopes[scopes.length - 1];
    base = scope === undefined ? root : scope.target;
  }
  const segments = path.segments;
  const atRoot = base === root;
  if (atRoot && !includeBrand && segments[0] === "brand") {
    return null;
  }
  if (segments.length === 0) {
    return base === root ? null : base;
  }
  let current = base;
  for (const segment of segments) {
    if (/^\d+$/.test(segment)) {
      if (current.kind !== "array") {
        current.kind = "array";
      }
      if (current.item === null) {
        current.item = newVar();
      }
      current = current.item;
      continue;
    }
    if (segment === "length" && current.kind === "array") {
      return null;
    }
    current = childOf(current, segment);
  }
  return current;
}

function markRequiredChain(path: PathRef, scopes: readonly ExtractScope[], root: VarInfo, includeBrand: boolean): void {
  // Mark every intermediate object on the path as required.
  if (path.special !== null || path.segments.length <= 1) {
    return;
  }
  for (let length = 1; length < path.segments.length; length++) {
    const prefix: PathRef = { ...path, segments: path.segments.slice(0, length) };
    const intermediate = resolveVar(prefix, scopes, root, includeBrand);
    if (intermediate !== null) {
      intermediate.required = true;
    }
  }
}

function useOperand(
  operand: Operand,
  usage: { value: boolean; condition: boolean; required: boolean; number?: boolean; date?: boolean; url?: boolean; defaultValue?: string | null },
  scopes: readonly ExtractScope[],
  root: VarInfo,
  includeBrand: boolean
): void {
  if (operand.type !== "path") {
    return;
  }
  const info = resolveVar(operand.path, scopes, root, includeBrand);
  if (info === null) {
    return;
  }
  if (usage.value) {
    info.usedAsValue = true;
    if (info.kind === "unknown") {
      info.kind = "string";
    }
  }
  if (usage.condition) {
    info.usedInCondition = true;
  }
  if (usage.required) {
    info.required = true;
    markRequiredChain(operand.path, scopes, root, includeBrand);
  }
  if (usage.number === true) {
    info.numberHint = true;
  }
  if (usage.date === true) {
    info.dateHint = true;
  }
  if (usage.url === true) {
    info.urlHint = true;
  }
  if (usage.defaultValue !== undefined && usage.defaultValue !== null && info.defaultValue === null) {
    info.defaultValue = usage.defaultValue;
  }
}

function useExpression(expression: Expression, conditional: boolean, asCondition: boolean, scopes: readonly ExtractScope[], root: VarInfo, includeBrand: boolean): void {
  if (expression.kind === "operand") {
    useOperand(expression.operand, { value: !asCondition, condition: asCondition, required: !conditional && !asCondition }, scopes, root, includeBrand);
    return;
  }
  const [first, second] = expression.args;
  switch (expression.name) {
    case "barcode":
    case "chart":
      if (first !== undefined) {
        useOperand(first, { value: true, condition: false, required: !conditional }, scopes, root, includeBrand);
      }
      break;
    case "qr":
      if (first !== undefined) {
        useOperand(first, { value: true, condition: false, required: !conditional, url: true }, scopes, root, includeBrand);
      }
      break;
    case "currency":
      if (first !== undefined) {
        useOperand(first, { value: true, condition: false, required: !conditional, number: true }, scopes, root, includeBrand);
      }
      if (second !== undefined) {
        useOperand(second, { value: true, condition: false, required: false }, scopes, root, includeBrand);
      }
      break;
    case "number":
      if (first !== undefined) {
        useOperand(first, { value: true, condition: false, required: !conditional, number: true }, scopes, root, includeBrand);
      }
      break;
    case "date":
      if (first !== undefined) {
        useOperand(first, { value: true, condition: false, required: !conditional, date: true }, scopes, root, includeBrand);
      }
      break;
    case "default": {
      const fallback = second !== undefined && second.type === "literal" && second.value !== null ? String(second.value) : null;
      if (first !== undefined) {
        useOperand(first, { value: true, condition: false, required: false, defaultValue: fallback }, scopes, root, includeBrand);
      }
      if (second !== undefined) {
        useOperand(second, { value: true, condition: false, required: false }, scopes, root, includeBrand);
      }
      break;
    }
    case "coalesce":
      for (const operand of expression.args) {
        useOperand(operand, { value: true, condition: false, required: false }, scopes, root, includeBrand);
      }
      break;
    case "eq":
    case "ne":
    case "and":
    case "or":
    case "not":
      for (const operand of expression.args) {
        useOperand(operand, { value: false, condition: true, required: false }, scopes, root, includeBrand);
      }
      break;
    case "gt":
    case "lt":
    case "gte":
    case "lte":
      for (const operand of expression.args) {
        useOperand(operand, { value: false, condition: true, required: false, number: true }, scopes, root, includeBrand);
      }
      break;
    case "add":
    case "sub":
    case "mul":
    case "div":
    case "pct":
      for (const operand of expression.args) {
        useOperand(operand, { value: true, condition: false, required: !conditional, number: true }, scopes, root, includeBrand);
      }
      break;
    default:
      for (const operand of expression.args) {
        useOperand(operand, { value: true, condition: false, required: !conditional }, scopes, root, includeBrand);
      }
      break;
  }
  for (const operand of expression.hash.values()) {
    useOperand(operand, { value: true, condition: false, required: false }, scopes, root, includeBrand);
  }
}

function walkForSchema(nodes: readonly TemplateNode[], conditional: boolean, scopes: ExtractScope[], root: VarInfo, includeBrand: boolean): void {
  for (const node of nodes) {
    switch (node.type) {
      case "text":
        break;
      case "output":
        useExpression(node.expression, conditional, false, scopes, root, includeBrand);
        break;
      case "if":
        useExpression(node.condition, conditional, true, scopes, root, includeBrand);
        walkForSchema(node.body, true, scopes, root, includeBrand);
        walkForSchema(node.inverse, true, scopes, root, includeBrand);
        break;
      case "each": {
        const info = resolveVar(node.target, scopes, root, includeBrand);
        if (info === null) {
          walkForSchema(node.body, true, scopes, root, includeBrand);
          walkForSchema(node.inverse, true, scopes, root, includeBrand);
          break;
        }
        info.kind = "array";
        info.children.clear();
        if (info.item === null) {
          info.item = newVar();
        }
        if (!conditional && node.inverse.length === 0) {
          info.required = true;
        }
        scopes.push({ target: info.item });
        walkForSchema(node.body, conditional, scopes, root, includeBrand);
        scopes.pop();
        walkForSchema(node.inverse, true, scopes, root, includeBrand);
        break;
      }
      default:
        break;
    }
  }
}

const IMAGE_NAME_REGEX = /(?:^|_)(?:image|img|logo|avatar|photo|picture|thumbnail|thumb|banner|headshot|icon|cover|screenshot|mockup|hero|crest|signature)(?:_url|_src)?$/i;
const URL_NAME_REGEX = /(?:^|_)(?:url|link|href|website|site|uri)$/i;
const COLOR_NAME_REGEX = /(?:^|_)(?:colou?r|hex|bg|background_color)$/i;
const EMAIL_NAME_REGEX = /(?:^|_)e?mail(?:_address)?$/i;
const DATE_NAME_REGEX = /(?:^|_)(?:date|deadline|valid_until|expires|expiry|due|issued)$|_(?:at|on|date)$/i;
const NUMBER_NAME_REGEX = /(?:^|_)(?:amount|price|total|subtotal|tax|tax_rate|qty|quantity|count|hours|rate|percent|percentage|rating|stars|score|sqft|beds|baths|unit_price|discount_amount|balance|fee|cost|value_num)$/i;
const BOOLEAN_NAME_REGEX = /^(?:is|has|show|hide|enable|enabled|include|use|allow)_/i;
const TEXTAREA_NAME_REGEX = /(?:^|_)(?:description|body|notes?|excerpt|summary|message|bio|terms|address|content|details|text|quote|testimonial|comment|instructions|about|footer)$/i;

function humanize(name: string): string {
  const spaced = name
    .replace(/[_-]+/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .trim();
  if (spaced.length === 0) {
    return name;
  }
  return spaced
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (["url", "id", "qr", "vat", "iban", "bic", "api", "pdf", "og", "cta", "sku", "kpi"].includes(lower)) {
        return lower.toUpperCase();
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function sampleType(sample: unknown): VarKind | null {
  if (sample === undefined || sample === null) {
    return null;
  }
  if (Array.isArray(sample)) {
    return "array";
  }
  if (typeof sample === "number") {
    return "number";
  }
  if (typeof sample === "boolean") {
    return "boolean";
  }
  if (typeof sample === "string") {
    return "string";
  }
  if (isPlainObject(sample)) {
    return "object";
  }
  return null;
}

function scalarProperty(info: VarInfo, name: string, sample: unknown): JsonSchemaProperty {
  const title = humanize(name);
  const sampleKind = sampleType(sample);
  let type: JsonSchemaProperty["type"];
  let widget: VariableWidget;
  let format: string | undefined;

  if (sampleKind === "number" || (sampleKind === null && (info.numberHint || NUMBER_NAME_REGEX.test(name)))) {
    type = "number";
    widget = "number";
  } else if (
    sampleKind === "boolean" ||
    (sampleKind === null && info.usedInCondition && !info.usedAsValue) ||
    (sampleKind === null && !info.usedAsValue && BOOLEAN_NAME_REGEX.test(name))
  ) {
    type = "boolean";
    widget = "checkbox";
  } else {
    type = "string";
    const sampleText = typeof sample === "string" ? sample : "";
    if (IMAGE_NAME_REGEX.test(name) || /^data:image\//i.test(sampleText)) {
      widget = "image_url";
      format = "uri";
    } else if (COLOR_NAME_REGEX.test(name) || /^#[0-9a-fA-F]{6}$/.test(sampleText)) {
      widget = "color";
    } else if (EMAIL_NAME_REGEX.test(name)) {
      widget = "email";
      format = "email";
    } else if (URL_NAME_REGEX.test(name) || /^https?:\/\//i.test(sampleText)) {
      widget = "url";
      format = "uri";
    } else if (info.dateHint || DATE_NAME_REGEX.test(name) || /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(sampleText)) {
      widget = "date";
      format = /T\d{2}:/.test(sampleText) ? "date-time" : "date";
    } else if (TEXTAREA_NAME_REGEX.test(name) || sampleText.length > 120 || sampleText.includes("\n")) {
      widget = "textarea";
    } else {
      widget = "text";
    }
  }

  const property: JsonSchemaProperty = { type, title, "x-rc-widget": widget };
  if (format !== undefined) {
    property.format = format;
  }
  if (info.defaultValue !== null) {
    property.default = type === "number" ? (toNumber(info.defaultValue) ?? info.defaultValue) : info.defaultValue;
  }
  if (sample !== undefined && sample !== null && sampleKind !== "object" && sampleKind !== "array") {
    property.examples = [sample];
  }
  return property;
}

function toProperty(info: VarInfo, name: string, sample: unknown): JsonSchemaProperty {
  const sampleKind = sampleType(sample);

  if (info.kind === "array" || (info.kind === "unknown" && sampleKind === "array")) {
    const sampleArray = Array.isArray(sample) ? sample : [];
    const firstItem: unknown = sampleArray[0];
    let items: JsonSchemaProperty;
    const itemInfo = info.item;
    if (itemInfo !== null && itemInfo.children.size > 0) {
      items = toObjectProperty(itemInfo, singularize(name), firstItem);
    } else if (itemInfo !== null) {
      items = scalarProperty(itemInfo, singularize(name), firstItem);
    } else {
      items = { type: "string", title: humanize(singularize(name)), "x-rc-widget": "text" };
    }
    return {
      type: "array",
      title: humanize(name),
      items,
      maxItems: COMPILER_LIMITS.maxLoopItems,
      "x-rc-widget": "list"
    };
  }

  if (info.kind === "object" || info.children.size > 0) {
    return toObjectProperty(info, name, sample);
  }

  return scalarProperty(info, name, sample);
}

function toObjectProperty(info: VarInfo, name: string, sample: unknown): JsonSchemaProperty {
  const properties: Record<string, JsonSchemaProperty> = {};
  const required: string[] = [];
  const sampleRecord = isPlainObject(sample) ? sample : {};
  for (const [key, child] of info.children) {
    properties[key] = toProperty(child, key, ownValue(sampleRecord, key));
    if (child.required) {
      required.push(key);
    }
  }
  return { type: "object", title: humanize(name), properties, required };
}

function singularize(name: string): string {
  if (/ies$/i.test(name)) {
    return `${name.slice(0, -3)}y`;
  }
  if (/(?:ss|us)$/i.test(name)) {
    return name;
  }
  if (/s$/i.test(name) && name.length > 1) {
    return name.slice(0, -1);
  }
  return `${name}_item`;
}

/**
 * Scans template HTML and CSS and returns a JSON Schema describing every
 * variable the template uses. brand.* variables are skipped (they come from
 * the Brand Kit) unless includeBrand is true.
 *
 * Type inference order: sampleData type > helper usage (currency/number/date/qr)
 * > {{#each}} (array) / nested paths (object) > {{#if}}-only (boolean) >
 * name heuristics (image_url, color, email, url, date, textarea) > string.
 *
 * @throws TemplateSyntaxError for invalid templates.
 */
export function extractVariablesSchema(html: string, css: string = "", options: ExtractSchemaOptions = {}): JsonSchemaObject {
  const root = newVar();
  root.kind = "object";
  const includeBrand = options.includeBrand === true;
  for (const source of [html, css]) {
    if (typeof source === "string" && source.length > 0) {
      const parsed = parseTemplateSource(source);
      walkForSchema(parsed.nodes, false, [], root, includeBrand);
    }
  }

  const sample = isPlainObject(options.sampleData) ? options.sampleData : {};
  const properties: Record<string, JsonSchemaProperty> = {};
  const required: string[] = [];
  for (const [key, child] of root.children) {
    properties[key] = toProperty(child, key, ownValue(sample, key));
    if (child.required) {
      required.push(key);
    }
  }
  return { type: "object", properties, required };
}

/**
 * Lists the top-level variable names used by a template (excluding brand.*).
 */
export function listTemplateVariables(html: string, css: string = ""): string[] {
  return Object.keys(extractVariablesSchema(html, css).properties);
}

/**
 * Produces a minimal sample object that satisfies a variables schema, used
 * when a template has no sample_data yet.
 */
export function sampleDataFromSchema(schema: JsonSchemaObject): Record<string, unknown> {
  const build = (property: JsonSchemaProperty, name: string): unknown => {
    if (property.default !== undefined) {
      return property.default;
    }
    const example = property.examples?.[0];
    if (example !== undefined) {
      return example;
    }
    switch (property.type) {
      case "number":
      case "integer":
        return 100;
      case "boolean":
        return true;
      case "array": {
        const item = property.items === undefined ? "Item" : build(property.items, singularize(name));
        return [item];
      }
      case "object": {
        const record: Record<string, unknown> = {};
        for (const [key, child] of Object.entries(property.properties ?? {})) {
          record[key] = build(child, key);
        }
        return record;
      }
      case "null":
        return null;
      default:
        break;
    }
    switch (property["x-rc-widget"]) {
      case "image_url":
        return "";
      case "color":
        return DEFAULT_BRAND_KIT_VALUES.accent_color;
      case "email":
        return "jane@example.com";
      case "url":
        return BRAND.url;
      case "date":
        return "2026-01-15";
      default:
        return property.title ?? humanize(name);
    }
  };
  const result: Record<string, unknown> = {};
  for (const [key, property] of Object.entries(schema.properties)) {
    result[key] = build(property, key);
  }
  return result;
}

/** Escapes text for a CSS content string; re-exported for template authors. */
export function cssContentString(value: unknown): string {
  return `"${escapeCssString(value)}"`;
}
