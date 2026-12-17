/**
 * Zero-zod, zero-template-catalog runtime entry point for browser tools
 * (free-tool-runtime.js). Keeps client bundles small.
 */
export { BRAND } from "./brand.js";
export { buildRenderDocument } from "./compiler.js";
export { DATA_IMAGE_URI_REGEX, MAX_ASSET_URL_LENGTH } from "./constants.js";
export { markdownToPrintHtml } from "./markdown.js";
export { RENDER_LIMITS } from "./plans.js";
export type { JsonSchemaProperty, MarkdownTheme, TemplateRecord } from "./types.js";
