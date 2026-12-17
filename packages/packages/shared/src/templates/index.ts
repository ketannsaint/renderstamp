/**
 * Built-in template registry for RenderStamp.
 *
 * v1.0 ships 8 flagship templates (4 PDF + 4 image). v1.1 (Batch 11) appends
 * 8 more specs to pdf-documents.ts / social-images.ts with no changes here.
 *
 * Built-in template ids are equal to their slugs (for example
 * "invoice-modern"), so API callers can pass either. Workspace templates use
 * generated ids ("tpl_...") and can never collide with these slugs.
 *
 * Records are built lazily on first access: variables_schema is extracted from
 * the real template source with the shared compiler, then enriched with
 * human-friendly titles/descriptions from each spec's field_hints. This keeps
 * the schema, the sample data and the template markup permanently in sync.
 */

import { extractVariablesSchema } from "../compiler.js";
import type {
  JsonSchemaObject,
  JsonSchemaProperty,
  RenderFormat,
  TemplateKind,
  TemplateRecord,
  VariableWidget
} from "../types.js";
import { PDF_DOCUMENT_TEMPLATE_SPECS } from "./pdf-documents.js";
import { SOCIAL_IMAGE_TEMPLATE_SPECS } from "./social-images.js";
import { EXPANDED_TEMPLATE_SPECS } from "./expanded.js";
import { CATALOG_60_TEMPLATE_SPECS } from "./catalog-60.js";

/* ------------------------------------------------------------------ */
/* Spec types                                                          */
/* ------------------------------------------------------------------ */

/**
 * page_format value for PDF templates whose page size is defined entirely by
 * the template's CSS @page rule (for example the 210mm x 90mm event ticket).
 * The renderer must use preferCSSPageSize and must not force a paper format.
 */
export const CUSTOM_PAGE_FORMAT = "custom";

/** Timestamp stamped on every built-in record (stable for cache keys). */
export const BUILTIN_TEMPLATE_TIMESTAMP = "2026-12-13T00:00:00.000Z";

export interface BuiltinFieldHint {
  title?: string | undefined;
  description?: string | undefined;
  widget?: VariableWidget | undefined;
  format?: string | undefined;
  enum?: readonly (string | number)[] | undefined;
  minimum?: number | undefined;
  maximum?: number | undefined;
  minItems?: number | undefined;
  maxItems?: number | undefined;
}

export interface BuiltinTemplateSpec {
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
  sample_data: Record<string, unknown>;
  /**
   * Schema enrichment keyed by property path. Use "." for nested objects and
   * a "[]" suffix to step into array items, e.g. "client.name" or
   * "items[].unit_price". Unknown paths throw at build time.
   */
  field_hints?: Readonly<Record<string, BuiltinFieldHint>> | undefined;
}

export interface BuiltinTemplateSummary {
  id: string;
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
  version: number;
  is_builtin: true;
  variables: string[];
  required_variables: string[];
}

export interface BuiltinTemplateFilter {
  kind?: TemplateKind | undefined;
  category?: string | undefined;
}

export class BuiltinTemplateError extends Error {
  override name = "BuiltinTemplateError";
}

/* ------------------------------------------------------------------ */
/* Registry                                                            */
/* ------------------------------------------------------------------ */

export const BUILTIN_TEMPLATE_SPECS: readonly BuiltinTemplateSpec[] = [
  ...PDF_DOCUMENT_TEMPLATE_SPECS,
  ...SOCIAL_IMAGE_TEMPLATE_SPECS,
  ...EXPANDED_TEMPLATE_SPECS,
  ...CATALOG_60_TEMPLATE_SPECS
];

export const BUILTIN_TEMPLATE_SLUGS: readonly string[] = BUILTIN_TEMPLATE_SPECS.map((spec) => spec.slug);

export const BUILTIN_TEMPLATE_COUNT = BUILTIN_TEMPLATE_SPECS.length;

/** Template used by POST /v1/render/carousel and the render_carousel MCP tool. */
export const CAROUSEL_SLIDE_TEMPLATE_ID = "social-carousel-slide";

export const BUILTIN_TEMPLATE_CATEGORIES: Readonly<Record<string, string>> = {
  invoices: "Invoices",
  certificates: "Certificates",
  proposals: "Quotes & Proposals",
  tickets: "Tickets & Badges",
  blog: "Blog & OG Images",
  social: "Social Media",
  ecommerce: "E-commerce",
  receipts: "Receipts",
  reports: "Reports",
  "real-estate": "Real Estate",
  marketing: "Marketing",
  saas: "SaaS & Product",
  local: "Local Business",
  business: "Business & HR",
  events: "Events & Badges"
};

const VALID_PAGE_FORMATS = new Set(["a3", "a4", "a5", "letter", "legal", "tabloid", "custom"]);

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function locateProperty(schema: JsonSchemaObject, path: string): JsonSchemaProperty | null {
  const segments = path.split(".");
  let properties: Record<string, JsonSchemaProperty> | undefined = schema.properties;
  let current: JsonSchemaProperty | null = null;
  for (const rawSegment of segments) {
    const intoItems = rawSegment.endsWith("[]");
    const segment = intoItems ? rawSegment.slice(0, -2) : rawSegment;
    if (properties === undefined || !Object.prototype.hasOwnProperty.call(properties, segment)) {
      return null;
    }
    const property: JsonSchemaProperty | undefined = properties[segment];
    if (property === undefined) {
      return null;
    }
    current = intoItems ? (property.items ?? null) : property;
    if (current === null) {
      return null;
    }
    properties = current.properties;
  }
  return current;
}

function applyHint(property: JsonSchemaProperty, hint: BuiltinFieldHint): void {
  if (hint.title !== undefined) {
    property.title = hint.title;
  }
  if (hint.description !== undefined) {
    property.description = hint.description;
  }
  if (hint.widget !== undefined) {
    property["x-rc-widget"] = hint.widget;
  }
  if (hint.format !== undefined) {
    property.format = hint.format;
  }
  if (hint.enum !== undefined) {
    property.enum = [...hint.enum];
  }
  if (hint.minimum !== undefined) {
    property.minimum = hint.minimum;
  }
  if (hint.maximum !== undefined) {
    property.maximum = hint.maximum;
  }
  if (hint.minItems !== undefined) {
    property.minItems = hint.minItems;
  }
  if (hint.maxItems !== undefined) {
    property.maxItems = hint.maxItems;
  }
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value as Record<string, unknown>)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
  }
  return value;
}

function cloneValue<T>(value: T): T {
  return structuredClone(value);
}

/**
 * Converts a spec into a complete TemplateRecord. Exported for tests and for
 * the v1.1 registry; regular callers should use getBuiltinTemplate().
 */
export function buildBuiltinTemplateRecord(spec: BuiltinTemplateSpec): TemplateRecord {
  if (!SLUG_PATTERN.test(spec.slug)) {
    throw new BuiltinTemplateError(`Invalid built-in template slug "${spec.slug}".`);
  }
  if (!Number.isInteger(spec.width) || !Number.isInteger(spec.height) || spec.width < 1 || spec.height < 1 || spec.width > 2400 || spec.height > 2400) {
    throw new BuiltinTemplateError(`Template "${spec.slug}" has invalid dimensions ${spec.width}x${spec.height}.`);
  }
  if ((spec.kind === "pdf") !== (spec.default_format === "pdf")) {
    throw new BuiltinTemplateError(`Template "${spec.slug}" kind "${spec.kind}" does not match default_format "${spec.default_format}".`);
  }
  if (!VALID_PAGE_FORMATS.has(spec.page_format)) {
    throw new BuiltinTemplateError(`Template "${spec.slug}" has invalid page_format "${spec.page_format}".`);
  }

  const schema = extractVariablesSchema(spec.html, spec.css, { sampleData: spec.sample_data });
  schema.title = spec.name;
  schema.description = spec.description;

  for (const [path, hint] of Object.entries(spec.field_hints ?? {})) {
    const property = locateProperty(schema, path);
    if (property === null) {
      throw new BuiltinTemplateError(`Template "${spec.slug}" has a field hint for unknown variable "${path}".`);
    }
    applyHint(property, hint);
  }

  return {
    id: spec.slug,
    workspace_id: null,
    slug: spec.slug,
    name: spec.name,
    description: spec.description,
    category: spec.category,
    kind: spec.kind,
    default_format: spec.default_format,
    width: spec.width,
    height: spec.height,
    page_format: spec.page_format,
    landscape: spec.landscape,
    html: spec.html,
    css: spec.css,
    variables_schema: schema,
    sample_data: cloneValue(spec.sample_data),
    version: 1,
    is_builtin: true,
    created_at: BUILTIN_TEMPLATE_TIMESTAMP,
    updated_at: BUILTIN_TEMPLATE_TIMESTAMP
  };
}

let registry: ReadonlyMap<string, TemplateRecord> | null = null;

function getRegistry(): ReadonlyMap<string, TemplateRecord> {
  if (registry !== null) {
    return registry;
  }
  const map = new Map<string, TemplateRecord>();
  for (const spec of BUILTIN_TEMPLATE_SPECS) {
    if (map.has(spec.slug)) {
      throw new BuiltinTemplateError(`Duplicate built-in template slug "${spec.slug}".`);
    }
    map.set(spec.slug, deepFreeze(buildBuiltinTemplateRecord(spec)));
  }
  registry = map;
  return map;
}

function normalizeId(idOrSlug: string): string {
  return idOrSlug.trim().toLowerCase();
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

/** True when the id (or slug) refers to a built-in template. */
export function isBuiltinTemplateId(idOrSlug: unknown): boolean {
  if (typeof idOrSlug !== "string" || idOrSlug.length === 0 || idOrSlug.length > 128) {
    return false;
  }
  return BUILTIN_TEMPLATE_SLUGS.includes(normalizeId(idOrSlug));
}

/**
 * Returns a mutable deep copy of a built-in template, or null when unknown.
 */
export function getBuiltinTemplate(idOrSlug: string): TemplateRecord | null {
  if (!isBuiltinTemplateId(idOrSlug)) {
    return null;
  }
  const record = getRegistry().get(normalizeId(idOrSlug));
  return record === undefined ? null : cloneValue(record);
}

/**
 * Returns a frozen, shared instance (no copy). Use for hot render paths that
 * only read the template.
 */
export function getBuiltinTemplateReadonly(idOrSlug: string): Readonly<TemplateRecord> | null {
  if (!isBuiltinTemplateId(idOrSlug)) {
    return null;
  }
  return getRegistry().get(normalizeId(idOrSlug)) ?? null;
}

/** Returns mutable deep copies of every built-in template in registry order. */
export function getBuiltinTemplates(): TemplateRecord[] {
  return Array.from(getRegistry().values(), (record) => cloneValue(record));
}

/** Lists built-in templates, optionally filtered by kind and/or category. */
export function listBuiltinTemplates(filter: BuiltinTemplateFilter = {}): TemplateRecord[] {
  return getBuiltinTemplates().filter(
    (record) =>
      (filter.kind === undefined || record.kind === filter.kind) &&
      (filter.category === undefined || record.category === filter.category)
  );
}

/** Lightweight catalog entry (no HTML/CSS) for MCP resources and listings. */
export function toBuiltinTemplateSummary(record: Readonly<TemplateRecord>): BuiltinTemplateSummary {
  return {
    id: record.id,
    slug: record.slug,
    name: record.name,
    description: record.description,
    category: record.category,
    kind: record.kind,
    default_format: record.default_format,
    width: record.width,
    height: record.height,
    page_format: record.page_format,
    landscape: record.landscape,
    version: record.version,
    is_builtin: true,
    variables: Object.keys(record.variables_schema.properties),
    required_variables: [...record.variables_schema.required]
  };
}

/** Catalog of all built-in templates without markup. */
export function builtinTemplateCatalog(filter: BuiltinTemplateFilter = {}): BuiltinTemplateSummary[] {
  return Array.from(getRegistry().values())
    .filter(
      (record) =>
        (filter.kind === undefined || record.kind === filter.kind) &&
        (filter.category === undefined || record.category === filter.category)
    )
    .map((record) => toBuiltinTemplateSummary(record));
}

export { PDF_DOCUMENT_TEMPLATE_SPECS } from "./pdf-documents.js";
export { SOCIAL_IMAGE_TEMPLATE_SPECS, svgDataUri } from "./social-images.js";
