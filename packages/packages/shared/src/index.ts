/**
 * @rendercraft/shared public entry point.
 *
 * Shared by the Cloudflare Worker (apps/worker), the Studio SPA and static
 * SEO build (apps/web). Every module here is runtime-neutral: Web Standard
 * APIs only, no Node built-ins, no DOM requirements, no eval.
 *
 * Built-in templates are exposed separately via "@rendercraft/shared/templates"
 * so bundles that do not need the template catalog stay small.
 */

export * from "./brand.js";
export * from "./brand-icons.js";
export * from "./constants.js";
export * from "./plans.js";
export * from "./credits.js";
export * from "./types.js";
export * from "./sanitizer.js";
export * from "./qr.js";
export * from "./svg-helpers.js";
export * from "./compiler.js";
export * from "./markdown.js";
export * from "./visual-compiler.js";

/** Version of the shared engine contract (kept in sync with BRAND.version). */
export const SHARED_ENGINE_VERSION = "2.1.0";

export {
  BUILTIN_TEMPLATE_SLUGS,
  getBuiltinTemplateReadonly,
  isBuiltinTemplateId
} from "./templates/index.js";
