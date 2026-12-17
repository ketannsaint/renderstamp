/** Zero-dependency validation constants shared by sanitizer, types, and client runtimes. */
export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const RENDER_ID_REGEX = /^[A-Za-z0-9_-]{8,64}$/;
export const DATA_IMAGE_URI_REGEX = /^data:image\/(?:png|jpeg|webp|svg\+xml);/i;

export const MAX_HTML_LENGTH = 524288;
export const MAX_CSS_LENGTH = 262144;
export const MAX_MARKDOWN_LENGTH = 524288;
export const MAX_ASSET_URL_LENGTH = 262144;
