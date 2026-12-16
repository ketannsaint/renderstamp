"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RenderStamp = void 0;
const n8n_workflow_1 = require("n8n-workflow");
const CREDENTIAL_NAME = 'renderStampApi';
const REQUEST_TIMEOUT_MS = 120_000;
const MAX_RETRIES = 2;
const MAX_RETRY_WAIT_SECONDS = 30;
const RETRYABLE_CODES = new Set(['RATE_LIMITED', 'UPSTREAM_RATE_LIMITED']);
const MAX_BATCH_CHUNK = 20;
const MAX_CAROUSEL_SLIDES = 10;
const MAX_CAROUSEL_POINTS = 6;
const TEMPLATE_PAGE_SIZE = 100;
const MAX_TEMPLATE_PAGES = 50;
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const FORMAT_EXTENSIONS = {
    pdf: 'pdf',
    png: 'png',
    jpeg: 'jpg',
    webp: 'webp',
};
const FORMAT_MIME_TYPES = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
};
function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value))
        return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}
function normalizeBaseUrl(context, raw) {
    const text = typeof raw === 'string' ? raw.trim().replace(/\/+$/, '').replace(/\/v1$/i, '') : '';
    let url;
    try {
        url = new URL(text);
    }
    catch {
        throw new n8n_workflow_1.NodeOperationError(context.getNode(), 'The RenderStamp credential has an invalid Base URL.', {
            description: 'Use the root URL of your deployment, for example https://renderstamp.com',
        });
    }
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) {
        throw new n8n_workflow_1.NodeOperationError(context.getNode(), 'The RenderStamp Base URL must use https://.', {
            description: 'Plain http:// is only allowed for localhost during development.',
        });
    }
    return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}
function lowerCaseHeaders(headers) {
    const result = {};
    if (!isPlainObject(headers))
        return result;
    for (const [key, value] of Object.entries(headers)) {
        if (typeof value === 'string')
            result[key.toLowerCase()] = value;
        else if (typeof value === 'number')
            result[key.toLowerCase()] = String(value);
        else if (Array.isArray(value) && typeof value[0] === 'string')
            result[key.toLowerCase()] = value[0];
    }
    return result;
}
function toBuffer(body) {
    if (Buffer.isBuffer(body))
        return body;
    if (body instanceof ArrayBuffer)
        return Buffer.from(body);
    if (ArrayBuffer.isView(body))
        return Buffer.from(body.buffer, body.byteOffset, body.byteLength);
    if (typeof body === 'string')
        return Buffer.from(body, 'utf8');
    return Buffer.alloc(0);
}
function toJson(body) {
    if (isPlainObject(body) || Array.isArray(body))
        return body;
    const text = typeof body === 'string' ? body : toBuffer(body).toString('utf8');
    if (text.trim().length === 0)
        return {};
    try {
        return JSON.parse(text);
    }
    catch {
        return { raw: text.slice(0, 2000) };
    }
}
function retryAfterSeconds(headers, details) {
    const header = headers['retry-after'];
    if (header !== undefined && /^\d{1,6}$/.test(header.trim()))
        return Number.parseInt(header.trim(), 10);
    if (isPlainObject(details) && typeof details.retry_after_seconds === 'number')
        return details.retry_after_seconds;
    return null;
}
function setPath(target, path, value) {
    const parts = path.split('.').map((part) => part.trim());
    if (parts.some((part) => part.length === 0 || BLOCKED_KEYS.has(part))) {
        throw new Error(`"${path}" is not a valid field name.`);
    }
    let cursor = target;
    for (let index = 0; index < parts.length - 1; index++) {
        const key = parts[index];
        const next = cursor[key];
        if (!isPlainObject(next)) {
            cursor[key] = {};
        }
        cursor = cursor[key];
    }
    cursor[parts[parts.length - 1]] = value;
}
function fileNameFromDisposition(disposition) {
    if (disposition === undefined)
        return null;
    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
    if (match === null)
        return null;
    const name = decodeURIComponent(match[1]).replace(/[\\/:*?"<>|]+/g, '_').trim();
    return name.length > 0 ? name : null;
}
function withExtension(name, format) {
    const extension = FORMAT_EXTENSIONS[format] ?? format;
    return name.toLowerCase().endsWith(`.${extension}`) ? name : `${name}.${extension}`;
}
function toNodeError(context, error, itemIndex) {
    if (error instanceof n8n_workflow_1.NodeApiError || error instanceof n8n_workflow_1.NodeOperationError)
        return error;
    return new n8n_workflow_1.NodeOperationError(context.getNode(), error instanceof Error ? error : new Error(String(error)), { itemIndex });
}
function apiErrorFromResponse(context, response, itemIndex) {
    const parsed = toJson(response.body);
    const envelope = isPlainObject(parsed) && isPlainObject(parsed.error) ? parsed.error : {};
    const code = typeof envelope.code === 'string' ? envelope.code : `HTTP_${response.statusCode}`;
    const message = typeof envelope.message === 'string' && envelope.message.length > 0
        ? envelope.message
        : `RenderStamp returned HTTP ${response.statusCode}.`;
    const requestId = typeof envelope.request_id === 'string' ? envelope.request_id : response.headers['x-request-id'];
    const hints = {
        UNAUTHORIZED: 'Check the API key in the RenderStamp credential.',
        QUOTA_EXCEEDED: 'The monthly credit quota is used up. Upgrade the plan or wait for the next period.',
        PLAN_UPGRADE_REQUIRED: 'This feature needs a higher RenderStamp plan.',
        PLAN_LIMIT_REACHED: 'Lower the chunk size or upgrade the plan.',
        VALIDATION_ERROR: 'Check the node parameters and the data sent to the template.',
        NOT_FOUND: 'Check the template ID. Custom templates need a key from the same workspace.',
    };
    const descriptionParts = [hints[code], requestId !== undefined ? `Request ID: ${requestId}` : undefined].filter((part) => part !== undefined);
    const errorResponse = {
        code,
        message,
        httpCode: String(response.statusCode),
    };
    if (requestId !== undefined)
        errorResponse.request_id = requestId;
    if (isPlainObject(envelope.details))
        errorResponse.details = envelope.details;
    return new n8n_workflow_1.NodeApiError(context.getNode(), errorResponse, {
        message: `${code}: ${message}`,
        description: descriptionParts.join(' '),
        httpCode: String(response.statusCode),
        itemIndex,
    });
}
async function rcRequest(request) {
    const credentials = await this.getCredentials(CREDENTIAL_NAME);
    const baseUrl = normalizeBaseUrl(this, credentials.baseUrl);
    const options = {
        method: request.method,
        url: `${baseUrl}${request.path}`,
        returnFullResponse: true,
        ignoreHttpStatusErrors: true,
        timeout: REQUEST_TIMEOUT_MS,
        headers: { 'User-Agent': 'n8n-nodes-renderstamp' },
    };
    if (request.qs !== undefined)
        options.qs = request.qs;
    if (request.body !== undefined) {
        options.body = request.body;
        options.headers = { ...options.headers, 'Content-Type': 'application/json' };
    }
    if (request.binary === true) {
        options.encoding = 'arraybuffer';
        options.json = false;
        if (request.body !== undefined)
            options.body = JSON.stringify(request.body);
        options.headers = { ...options.headers, Accept: '*/*' };
    }
    else {
        options.json = true;
        options.headers = { ...options.headers, Accept: 'application/json' };
    }
    for (let attempt = 0;; attempt++) {
        const raw = (await this.helpers.httpRequestWithAuthentication.call(this, CREDENTIAL_NAME, options));
        const response = {
            statusCode: typeof raw.statusCode === 'number' ? raw.statusCode : 0,
            headers: lowerCaseHeaders(raw.headers),
            body: raw.body,
        };
        if (response.statusCode >= 200 && response.statusCode < 300) {
            return response;
        }
        if ((response.statusCode === 429 || response.statusCode === 503) && attempt < MAX_RETRIES) {
            const parsed = toJson(response.body);
            const envelope = isPlainObject(parsed) && isPlainObject(parsed.error) ? parsed.error : {};
            const code = typeof envelope.code === 'string' ? envelope.code : '';
            const wait = retryAfterSeconds(response.headers, envelope.details);
            if (RETRYABLE_CODES.has(code) && wait !== null && wait <= MAX_RETRY_WAIT_SECONDS) {
                await (0, n8n_workflow_1.sleep)(Math.max(1, wait) * 1000);
                continue;
            }
        }
        throw apiErrorFromResponse(this, response, request.itemIndex);
    }
}
function readJsonObject(context, name, itemIndex) {
    const value = context.getNodeParameter(name, itemIndex, {});
    let parsed = value;
    if (typeof value === 'string') {
        if (value.trim().length === 0)
            return {};
        try {
            parsed = (0, n8n_workflow_1.jsonParse)(value);
        }
        catch {
            throw new n8n_workflow_1.NodeOperationError(context.getNode(), `"${name}" is not valid JSON.`, { itemIndex });
        }
    }
    if (!isPlainObject(parsed)) {
        throw new n8n_workflow_1.NodeOperationError(context.getNode(), `"${name}" must be a JSON object, for example {"title": "Hello"}.`, {
            itemIndex,
        });
    }
    return parsed;
}
function readTemplateData(context, itemIndex, inputJson) {
    const mode = context.getNodeParameter('dataMode', itemIndex, 'json');
    if (mode === 'input') {
        return { ...inputJson };
    }
    if (mode === 'fields') {
        const fields = context.getNodeParameter('dataFields.field', itemIndex, []);
        const data = {};
        for (const field of fields) {
            const name = typeof field.name === 'string' ? field.name.trim() : '';
            if (name.length === 0)
                continue;
            try {
                setPath(data, name, field.value ?? '');
            }
            catch (error) {
                throw new n8n_workflow_1.NodeOperationError(context.getNode(), error.message, { itemIndex });
            }
        }
        return data;
    }
    return readJsonObject(context, 'dataJson', itemIndex);
}
function readIntegerOption(raw, name, minimum, maximum) {
    const value = raw[name];
    if (typeof value !== 'number' || value === 0)
        return undefined;
    if (!Number.isInteger(value) || value < minimum || value > maximum) {
        throw new Error(`Option "${name}" must be an integer from ${minimum} to ${maximum}, or 0 to use the default.`);
    }
    return value;
}
function buildRenderOptions(raw) {
    const options = {};
    const width = readIntegerOption(raw, 'width', 1, 2400);
    const height = readIntegerOption(raw, 'height', 1, 2400);
    const scale = readIntegerOption(raw, 'scale', 1, 2);
    const quality = readIntegerOption(raw, 'quality', 1, 100);
    const timeout = readIntegerOption(raw, 'timeoutMs', 1000, 15000);
    if (width !== undefined)
        options.width = width;
    if (height !== undefined)
        options.height = height;
    if (scale !== undefined)
        options.scale = scale;
    if (quality !== undefined)
        options.quality = quality;
    if (typeof raw.pageFormat === 'string' && raw.pageFormat.length > 0)
        options.page_format = raw.pageFormat;
    if (typeof raw.landscape === 'boolean')
        options.landscape = raw.landscape;
    if (typeof raw.margin === 'string' && raw.margin.trim().length > 0) {
        const margin = raw.margin.trim();
        options.margin = { top: margin, right: margin, bottom: margin, left: margin };
    }
    if (typeof raw.omitBackground === 'boolean')
        options.omit_background = raw.omitBackground;
    if (typeof raw.fullPage === 'boolean')
        options.full_page = raw.fullPage;
    if (timeout !== undefined)
        options.timeout_ms = timeout;
    if (typeof raw.fileName === 'string' && raw.fileName.trim().length > 0) {
        options.filename = raw.fileName.trim().replace(/[^A-Za-z0-9._-]+/g, '-').slice(0, 120);
    }
    return Object.keys(options).length > 0 ? options : undefined;
}
function applyCommonOptions(body, raw, output) {
    if (typeof raw.brandKitId === 'string' && raw.brandKitId.trim().length > 0)
        body.brand_kit_id = raw.brandKitId.trim();
    if (typeof raw.cache === 'boolean')
        body.cache = raw.cache;
    if (raw.zeroRetention === true) {
        if (output !== 'binary') {
            throw new Error('Zero Retention needs Output set to "File (Binary Data)", because no CDN URL is stored.');
        }
        body.zero_retention = true;
    }
}
async function binaryResult(context, response, format, binaryPropertyName, itemIndex) {
    const bytes = toBuffer(response.body);
    if (bytes.byteLength === 0) {
        throw new n8n_workflow_1.NodeOperationError(context.getNode(), 'RenderStamp returned an empty file.', { itemIndex });
    }
    const headers = response.headers;
    const mimeType = (headers['content-type'] ?? FORMAT_MIME_TYPES[format] ?? 'application/octet-stream').split(';')[0]?.trim() ?? 'application/octet-stream';
    const renderId = headers['x-render-id'] ?? 'render';
    const resolvedFormat = Object.keys(FORMAT_MIME_TYPES).find((key) => FORMAT_MIME_TYPES[key] === mimeType) ?? format;
    const fileName = withExtension(fileNameFromDisposition(headers['content-disposition']) ?? `renderstamp-${renderId}`, resolvedFormat);
    const binary = await context.helpers.prepareBinaryData(bytes, fileName, mimeType);
    const json = {
        id: renderId,
        format: resolvedFormat,
        mime_type: mimeType,
        file_name: fileName,
        size_bytes: bytes.byteLength,
        cached: headers['x-cache'] === 'HIT',
    };
    if (headers['x-render-ms'] !== undefined)
        json.render_ms = Number(headers['x-render-ms']);
    if (headers['x-render-warnings'] !== undefined) {
        try {
            const parsed = (0, n8n_workflow_1.jsonParse)(decodeURIComponent(headers['x-render-warnings']));
            if (Array.isArray(parsed) && parsed.every((warning) => typeof warning === 'string'))
                json.warnings = parsed;
        }
        catch {
        }
    }
    if (headers['x-credits-used'] !== undefined)
        json.credits_used = Number(headers['x-credits-used']);
    if (headers['x-credits-remaining'] !== undefined)
        json.credits_remaining = Number(headers['x-credits-remaining']);
    return { json, binary: { [binaryPropertyName]: binary }, pairedItem: { item: itemIndex } };
}
function jsonResult(response, itemIndex) {
    const parsed = toJson(response.body);
    return { json: isPlainObject(parsed) ? parsed : { result: parsed }, pairedItem: { item: itemIndex } };
}
async function singleRender(context, path, body, format, output, itemIndex) {
    if (output === 'binary') {
        const binaryPropertyName = context.getNodeParameter('binaryPropertyName', itemIndex, 'data').trim() || 'data';
        const response = await rcRequest.call(context, {
            method: 'POST',
            path,
            body: { ...body, response_type: 'binary' },
            binary: true,
            itemIndex,
        });
        return await binaryResult(context, response, format, binaryPropertyName, itemIndex);
    }
    const response = await rcRequest.call(context, { method: 'POST', path, body: { ...body, response_type: 'url' }, itemIndex });
    return jsonResult(response, itemIndex);
}
async function renderTemplate(context, itemIndex, item) {
    const templateId = context.getNodeParameter('templateId', itemIndex).trim();
    if (templateId.length === 0) {
        throw new n8n_workflow_1.NodeOperationError(context.getNode(), 'Choose a template.', { itemIndex });
    }
    const format = context.getNodeParameter('format', itemIndex, '');
    const output = context.getNodeParameter('output', itemIndex, 'url');
    const rawOptions = context.getNodeParameter('options', itemIndex, {});
    const body = { template_id: templateId, data: readTemplateData(context, itemIndex, item.json) };
    if (format.length > 0)
        body.format = format;
    const version = readIntegerOption(rawOptions, 'version', 1, Number.MAX_SAFE_INTEGER);
    if (version !== undefined)
        body.version = version;
    applyCommonOptions(body, rawOptions, output);
    const renderOptions = buildRenderOptions(rawOptions);
    if (renderOptions !== undefined)
        body.options = renderOptions;
    return [await singleRender(context, '/v1/render', body, format.length > 0 ? format : 'pdf', output, itemIndex)];
}
async function renderHtml(context, itemIndex) {
    const html = context.getNodeParameter('html', itemIndex);
    if (html.trim().length === 0) {
        throw new n8n_workflow_1.NodeOperationError(context.getNode(), 'HTML is required.', { itemIndex });
    }
    const css = context.getNodeParameter('css', itemIndex, '');
    const format = context.getNodeParameter('htmlFormat', itemIndex, 'pdf');
    const output = context.getNodeParameter('output', itemIndex, 'url');
    const rawOptions = context.getNodeParameter('options', itemIndex, {});
    const body = { html, format };
    if (css.trim().length > 0)
        body.css = css;
    if (typeof rawOptions.dataJson === 'string' && rawOptions.dataJson.trim().length > 0) {
        let data;
        try {
            data = (0, n8n_workflow_1.jsonParse)(rawOptions.dataJson);
        }
        catch {
            throw new n8n_workflow_1.NodeOperationError(context.getNode(), '"Variables (JSON)" is not valid JSON.', { itemIndex });
        }
        if (!isPlainObject(data)) {
            throw new n8n_workflow_1.NodeOperationError(context.getNode(), '"Variables (JSON)" must be a JSON object.', { itemIndex });
        }
        body.data = data;
    }
    applyCommonOptions(body, rawOptions, output);
    const renderOptions = buildRenderOptions(rawOptions);
    if (renderOptions !== undefined)
        body.options = renderOptions;
    return [await singleRender(context, '/v1/render/html', body, format, output, itemIndex)];
}
async function renderMarkdown(context, itemIndex) {
    const markdown = context.getNodeParameter('markdown', itemIndex);
    if (markdown.trim().length === 0) {
        throw new n8n_workflow_1.NodeOperationError(context.getNode(), 'Markdown is required.', { itemIndex });
    }
    const title = context.getNodeParameter('title', itemIndex, '').trim();
    const theme = context.getNodeParameter('theme', itemIndex, 'clean');
    const format = context.getNodeParameter('documentFormat', itemIndex, 'pdf');
    const output = context.getNodeParameter('output', itemIndex, 'url');
    const rawOptions = context.getNodeParameter('options', itemIndex, {});
    const body = { markdown, theme, format };
    if (title.length > 0)
        body.title = title;
    applyCommonOptions(body, rawOptions, output);
    const renderOptions = buildRenderOptions(rawOptions);
    if (renderOptions !== undefined)
        body.options = renderOptions;
    return [await singleRender(context, '/v1/render/markdown', body, format, output, itemIndex)];
}
function readSlides(context, itemIndex) {
    const mode = context.getNodeParameter('slidesMode', itemIndex, 'fields');
    let slides = [];
    if (mode === 'json') {
        const raw = context.getNodeParameter('slidesJson', itemIndex, '[]');
        let parsed = raw;
        if (typeof raw === 'string') {
            try {
                parsed = (0, n8n_workflow_1.jsonParse)(raw);
            }
            catch {
                throw new n8n_workflow_1.NodeOperationError(context.getNode(), '"Slides (JSON)" is not valid JSON.', { itemIndex });
            }
        }
        if (!Array.isArray(parsed) || !parsed.every((slide) => isPlainObject(slide))) {
            throw new n8n_workflow_1.NodeOperationError(context.getNode(), '"Slides (JSON)" must be an array of slide objects.', { itemIndex });
        }
        slides = parsed;
    }
    else {
        const entries = context.getNodeParameter('slides.slide', itemIndex, []);
        slides = entries.map((entry) => {
            const slide = { headline: typeof entry.headline === 'string' ? entry.headline : '' };
            if (typeof entry.badge === 'string' && entry.badge.trim().length > 0)
                slide.badge = entry.badge.trim();
            if (typeof entry.body === 'string' && entry.body.trim().length > 0)
                slide.body = entry.body;
            if (typeof entry.points === 'string' && entry.points.trim().length > 0) {
                slide.points = entry.points
                    .split(/\r?\n/)
                    .map((point) => point.trim())
                    .filter((point) => point.length > 0)
                    .slice(0, MAX_CAROUSEL_POINTS);
            }
            if (typeof entry.imageUrl === 'string' && entry.imageUrl.trim().length > 0)
                slide.image_url = entry.imageUrl.trim();
            return slide;
        });
    }
    if (slides.length === 0 || slides.length > MAX_CAROUSEL_SLIDES) {
        throw new n8n_workflow_1.NodeOperationError(context.getNode(), `A carousel needs 1 to ${MAX_CAROUSEL_SLIDES} slides (got ${slides.length}).`, {
            itemIndex,
        });
    }
    slides.forEach((slide, index) => {
        if (typeof slide.headline !== 'string' || slide.headline.trim().length === 0) {
            throw new n8n_workflow_1.NodeOperationError(context.getNode(), `Slide ${index + 1} needs a headline.`, { itemIndex });
        }
    });
    return slides;
}
async function renderCarousel(context, itemIndex) {
    const slides = readSlides(context, itemIndex);
    const format = context.getNodeParameter('carouselFormat', itemIndex, 'pdf');
    const output = context.getNodeParameter('output', itemIndex, 'url');
    const rawOptions = context.getNodeParameter('options', itemIndex, {});
    const body = { slides, format };
    const authorName = context.getNodeParameter('authorName', itemIndex, '').trim();
    const authorHandle = context.getNodeParameter('authorHandle', itemIndex, '').trim();
    if (authorName.length > 0)
        body.author_name = authorName;
    if (authorHandle.length > 0)
        body.author_handle = authorHandle;
    if (typeof rawOptions.brandKitId === 'string' && rawOptions.brandKitId.trim().length > 0)
        body.brand_kit_id = rawOptions.brandKitId.trim();
    if (typeof rawOptions.cache === 'boolean')
        body.cache = rawOptions.cache;
    if (format === 'pdf') {
        return [await singleRender(context, '/v1/render/carousel', body, 'pdf', output, itemIndex)];
    }
    if (output === 'url') {
        const response = await rcRequest.call(context, { method: 'POST', path: '/v1/render/carousel', body: { ...body, response_type: 'url' }, itemIndex });
        return [jsonResult(response, itemIndex)];
    }
    const binaryPropertyName = context.getNodeParameter('binaryPropertyName', itemIndex, 'data').trim() || 'data';
    const response = await rcRequest.call(context, { method: 'POST', path: '/v1/render/carousel', body: { ...body, response_type: 'base64' }, itemIndex });
    const parsed = toJson(response.body);
    if (!isPlainObject(parsed) || !Array.isArray(parsed.slides)) {
        throw new n8n_workflow_1.NodeOperationError(context.getNode(), 'RenderStamp returned an unexpected carousel response.', { itemIndex });
    }
    const binary = {};
    const summary = [];
    for (const entry of parsed.slides) {
        if (!isPlainObject(entry))
            continue;
        const slideNumber = typeof entry.index === 'number' ? entry.index + 1 : summary.length + 1;
        const key = `${binaryPropertyName}_${slideNumber}`;
        if (typeof entry.base64 === 'string' && entry.base64.length > 0) {
            binary[key] = await context.helpers.prepareBinaryData(Buffer.from(entry.base64, 'base64'), `carousel-slide-${slideNumber}.png`, typeof entry.mime_type === 'string' ? entry.mime_type : 'image/png');
        }
        summary.push({
            index: entry.index,
            id: entry.id,
            url: entry.url,
            render_ms: entry.render_ms,
            cached: entry.cached,
            binary_property: binary[key] !== undefined ? key : null,
        });
    }
    const json = {
        format: 'png',
        slides: summary,
        credits_used: parsed.credits_used,
        credits_remaining: parsed.credits_remaining,
    };
    if (Array.isArray(parsed.failed))
        json.failed = parsed.failed;
    return [{ json, binary, pairedItem: { item: itemIndex } }];
}
async function renderBatch(context, items) {
    const chunkSize = Math.min(MAX_BATCH_CHUNK, Math.max(1, Math.floor(context.getNodeParameter('chunkSize', 0, 5))));
    const results = [];
    for (let start = 0; start < items.length; start += chunkSize) {
        const indexes = Array.from({ length: Math.min(chunkSize, items.length - start) }, (_, offset) => start + offset);
        const first = indexes[0];
        const templateId = context.getNodeParameter('templateId', first).trim();
        if (templateId.length === 0) {
            throw new n8n_workflow_1.NodeOperationError(context.getNode(), 'Choose a template.', { itemIndex: first });
        }
        const format = context.getNodeParameter('format', first, '');
        const rawOptions = context.getNodeParameter('options', first, {});
        const includeInput = context.getNodeParameter('includeInputData', first, false);
        const dataByItem = [];
        const prepared = [];
        for (const itemIndex of indexes) {
            try {
                dataByItem.push(readTemplateData(context, itemIndex, items[itemIndex].json));
                prepared.push(itemIndex);
            }
            catch (error) {
                if (!context.continueOnFail())
                    throw toNodeError(context, error, itemIndex);
                results.push({ json: { error: error.message }, pairedItem: { item: itemIndex } });
            }
        }
        if (prepared.length === 0)
            continue;
        const body = { template_id: templateId, items: dataByItem };
        if (format.length > 0)
            body.format = format;
        if (typeof rawOptions.version === 'number' && rawOptions.version > 0)
            body.version = rawOptions.version;
        if (typeof rawOptions.brandKitId === 'string' && rawOptions.brandKitId.trim().length > 0)
            body.brand_kit_id = rawOptions.brandKitId.trim();
        if (typeof rawOptions.cache === 'boolean')
            body.cache = rawOptions.cache;
        if (typeof rawOptions.webhookUrl === 'string' && rawOptions.webhookUrl.trim().length > 0)
            body.webhook_url = rawOptions.webhookUrl.trim();
        const renderOptions = buildRenderOptions(rawOptions);
        if (renderOptions !== undefined)
            body.options = renderOptions;
        let parsed;
        try {
            const response = await rcRequest.call(context, { method: 'POST', path: '/v1/render/batch', body, itemIndex: first });
            parsed = toJson(response.body);
        }
        catch (error) {
            if (!context.continueOnFail())
                throw toNodeError(context, error, first);
            for (const itemIndex of prepared) {
                results.push({ json: { error: error.message }, pairedItem: { item: itemIndex } });
            }
            continue;
        }
        const job = isPlainObject(parsed) ? parsed : {};
        const jobResults = Array.isArray(job.results) ? job.results : [];
        const byIndex = new Map();
        for (const entry of jobResults) {
            if (isPlainObject(entry) && typeof entry.index === 'number')
                byIndex.set(entry.index, entry);
        }
        const failures = [];
        prepared.forEach((itemIndex, position) => {
            const entry = byIndex.get(position) ?? { index: position, status: 'failed', error: 'MISSING_RESULT: No result was returned for this item.' };
            const result = { ...entry, index: itemIndex, job_id: job.job_id ?? null };
            const failed = result.status !== 'succeeded';
            if (failed) {
                result.error = batchItemError(result);
                failures.push(`item ${itemIndex + 1}: ${result.error}`);
            }
            const json = includeInput ? { ...items[itemIndex].json, renderstamp: result } : result;
            if (failed && context.continueOnFail()) {
                json.error = result.error;
            }
            results.push({ json, pairedItem: { item: itemIndex } });
        });
        if (failures.length > 0 && !context.continueOnFail()) {
            throw new n8n_workflow_1.NodeOperationError(context.getNode(), `${failures.length} of ${prepared.length} batch items failed.`, {
                itemIndex: first,
                description: `${failures.slice(0, 5).join('; ')}. Turn on "Continue On Fail" in the node settings to keep the successful results.`,
            });
        }
    }
    return results;
}
function batchItemError(result) {
    if (typeof result.error === 'string' && result.error.length > 0)
        return result.error;
    const code = typeof result.error_code === 'string' ? result.error_code : 'RENDER_FAILED';
    const message = typeof result.error_message === 'string' && result.error_message.length > 0 ? result.error_message : 'Render failed.';
    return `${code}: ${message}`;
}
async function listTemplatesOperation(context, itemIndex) {
    const returnAll = context.getNodeParameter('returnAll', itemIndex, false);
    const limit = returnAll ? Number.POSITIVE_INFINITY : context.getNodeParameter('limit', itemIndex, 50);
    const filters = context.getNodeParameter('filters', itemIndex, {});
    const simplify = context.getNodeParameter('simplify', itemIndex, true);
    const qs = { limit: TEMPLATE_PAGE_SIZE };
    if (typeof filters.kind === 'string' && filters.kind.length > 0)
        qs.kind = filters.kind;
    if (typeof filters.category === 'string' && filters.category.trim().length > 0)
        qs.category = filters.category.trim();
    if (filters.includeBuiltin === false)
        qs.include_builtin = 'false';
    const templates = [];
    let cursor = null;
    for (let page = 0; page < MAX_TEMPLATE_PAGES && templates.length < limit; page++) {
        const response = await rcRequest.call(context, {
            method: 'GET',
            path: '/v1/templates',
            qs: cursor === null ? qs : { ...qs, cursor },
            itemIndex,
        });
        const parsed = toJson(response.body);
        const body = isPlainObject(parsed) ? parsed : {};
        const builtin = Array.isArray(body.builtin) ? body.builtin : [];
        const custom = Array.isArray(body.items) ? body.items : [];
        templates.push(...(page === 0 ? builtin : []), ...custom);
        cursor = typeof body.next_cursor === 'string' && body.next_cursor.length > 0 ? body.next_cursor : null;
        if (cursor === null)
            break;
    }
    return templates.slice(0, Number.isFinite(limit) ? limit : undefined).map((template) => {
        const json = { ...template };
        if (simplify) {
            delete json.html;
            delete json.css;
        }
        return { json, pairedItem: { item: itemIndex } };
    });
}
async function getTemplateOperation(context, itemIndex) {
    const templateId = context.getNodeParameter('templateId', itemIndex).trim();
    if (templateId.length === 0) {
        throw new n8n_workflow_1.NodeOperationError(context.getNode(), 'Choose a template.', { itemIndex });
    }
    const version = context.getNodeParameter('version', itemIndex, 0);
    const simplify = context.getNodeParameter('simplify', itemIndex, true);
    const response = await rcRequest.call(context, {
        method: 'GET',
        path: `/v1/templates/${encodeURIComponent(templateId)}`,
        qs: version > 0 ? { version } : undefined,
        itemIndex,
    });
    const result = jsonResult(response, itemIndex);
    if (simplify) {
        delete result.json.html;
        delete result.json.css;
    }
    return [result];
}
async function getUsageOperation(context, itemIndex) {
    const response = await rcRequest.call(context, { method: 'GET', path: '/v1/usage', itemIndex });
    return [jsonResult(response, itemIndex)];
}
const SHOW_TEMPLATE_RENDER = { resource: ['render'], operation: ['template', 'batch'] };
const SHOW_SINGLE_RENDERS = { resource: ['render'], operation: ['template', 'html', 'markdown', 'carousel'] };
class RenderStamp {
    description = {
        displayName: 'RenderStamp',
        name: 'renderStamp',
        icon: 'file:renderstamp.svg',
        group: ['output'],
        version: 1,
        subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
        description: 'Render branded PDFs and images from templates, HTML, Markdown and carousels',
        defaults: {
            name: 'RenderStamp',
        },
        usableAsTool: true,
        inputs: [n8n_workflow_1.NodeConnectionTypes.Main],
        outputs: [n8n_workflow_1.NodeConnectionTypes.Main],
        credentials: [
            {
                name: CREDENTIAL_NAME,
                required: true,
            },
        ],
        properties: [
            {
                displayName: 'Resource',
                name: 'resource',
                type: 'options',
                noDataExpression: true,
                options: [
                    { name: 'Account', value: 'account' },
                    { name: 'Render', value: 'render' },
                    { name: 'Template', value: 'template' },
                ],
                default: 'render',
            },
            {
                displayName: 'Operation',
                name: 'operation',
                type: 'options',
                noDataExpression: true,
                displayOptions: { show: { resource: ['render'] } },
                options: [
                    {
                        name: 'Batch',
                        value: 'batch',
                        description: 'Render one template for many input items with one API call per chunk',
                        action: 'Batch render a template',
                    },
                    {
                        name: 'Carousel',
                        value: 'carousel',
                        description: 'Turn 1-10 slides into a LinkedIn PDF or one PNG per slide',
                        action: 'Render a carousel',
                    },
                    {
                        name: 'HTML',
                        value: 'html',
                        description: 'Render raw HTML and CSS to a PDF or image',
                        action: 'Render HTML',
                    },
                    {
                        name: 'Markdown',
                        value: 'markdown',
                        description: 'Turn Markdown into a themed, print-ready PDF or PNG',
                        action: 'Render markdown',
                    },
                    {
                        name: 'Template',
                        value: 'template',
                        description: 'Fill a template with data and render it to a PDF or image',
                        action: 'Render a template',
                    },
                ],
                default: 'template',
            },
            {
                displayName: 'Operation',
                name: 'operation',
                type: 'options',
                noDataExpression: true,
                displayOptions: { show: { resource: ['template'] } },
                options: [
                    {
                        name: 'Get',
                        value: 'get',
                        description: 'Get a template with its variables schema and sample data',
                        action: 'Get a template',
                    },
                    {
                        name: 'Get Many',
                        value: 'getMany',
                        description: 'List built-in and workspace templates',
                        action: 'Get many templates',
                    },
                ],
                default: 'getMany',
            },
            {
                displayName: 'Operation',
                name: 'operation',
                type: 'options',
                noDataExpression: true,
                displayOptions: { show: { resource: ['account'] } },
                options: [
                    {
                        name: 'Get Usage',
                        value: 'getUsage',
                        description: 'Get credits used, credits remaining and plan limits for this period',
                        action: 'Get usage',
                    },
                ],
                default: 'getUsage',
            },
            {
                displayName: 'Template Name or ID',
                name: 'templateId',
                type: 'options',
                typeOptions: { loadOptionsMethod: 'getTemplates' },
                required: true,
                default: '',
                description: 'Template to render. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
                displayOptions: { show: { resource: ['render', 'template'], operation: ['template', 'batch', 'get'] } },
            },
            {
                displayName: 'Data Source',
                name: 'dataMode',
                type: 'options',
                noDataExpression: true,
                options: [
                    { name: 'JSON', value: 'json', description: 'Write the template variables as a JSON object' },
                    { name: 'Fields', value: 'fields', description: 'Set each variable as a name/value pair (dots create nested objects)' },
                    { name: 'Input Item', value: 'input', description: 'Send the JSON of the incoming item as the template data' },
                ],
                default: 'json',
                displayOptions: { show: SHOW_TEMPLATE_RENDER },
            },
            {
                displayName: 'Data (JSON)',
                name: 'dataJson',
                type: 'json',
                default: '{}',
                description: 'Values for the template variables, for example {"recipient_name": "{{ $json.name }}"}',
                displayOptions: { show: { ...SHOW_TEMPLATE_RENDER, dataMode: ['json'] } },
            },
            {
                displayName: 'Fields',
                name: 'dataFields',
                type: 'fixedCollection',
                typeOptions: { multipleValues: true, sortable: true },
                placeholder: 'Add Field',
                default: {},
                displayOptions: { show: { ...SHOW_TEMPLATE_RENDER, dataMode: ['fields'] } },
                options: [
                    {
                        name: 'field',
                        displayName: 'Field',
                        values: [
                            {
                                displayName: 'Name',
                                name: 'name',
                                type: 'string',
                                default: '',
                                placeholder: 'client.name',
                                description: 'Variable name. Use dots for nested values, such as client.name.',
                            },
                            {
                                displayName: 'Value',
                                name: 'value',
                                type: 'string',
                                default: '',
                            },
                        ],
                    },
                ],
            },
            {
                displayName: 'Format',
                name: 'format',
                type: 'options',
                options: [
                    { name: 'Template Default', value: '' },
                    { name: 'JPEG', value: 'jpeg' },
                    { name: 'PDF', value: 'pdf' },
                    { name: 'PNG', value: 'png' },
                    { name: 'WebP', value: 'webp' },
                ],
                default: '',
                description: 'Output format. PDF templates render to PDF; image templates render to PNG, JPEG or WebP.',
                displayOptions: { show: SHOW_TEMPLATE_RENDER },
            },
            {
                displayName: 'HTML',
                name: 'html',
                type: 'string',
                typeOptions: { rows: 10 },
                required: true,
                default: '',
                placeholder: '<h1>Hello {{name}}</h1>',
                description: 'HTML document or fragment (max 512 KB). External images and fonts must use public https:// URLs.',
                displayOptions: { show: { resource: ['render'], operation: ['html'] } },
            },
            {
                displayName: 'CSS',
                name: 'css',
                type: 'string',
                typeOptions: { rows: 6 },
                default: '',
                displayOptions: { show: { resource: ['render'], operation: ['html'] } },
            },
            {
                displayName: 'Format',
                name: 'htmlFormat',
                type: 'options',
                options: [
                    { name: 'JPEG', value: 'jpeg' },
                    { name: 'PDF', value: 'pdf' },
                    { name: 'PNG', value: 'png' },
                    { name: 'WebP', value: 'webp' },
                ],
                default: 'pdf',
                displayOptions: { show: { resource: ['render'], operation: ['html'] } },
            },
            {
                displayName: 'Markdown',
                name: 'markdown',
                type: 'string',
                typeOptions: { rows: 12 },
                required: true,
                default: '',
                placeholder: '# Weekly report',
                description: 'Markdown source with headings, lists, tables, code blocks, quotes and https images (max 512 KB)',
                displayOptions: { show: { resource: ['render'], operation: ['markdown'] } },
            },
            {
                displayName: 'Title',
                name: 'title',
                type: 'string',
                default: '',
                description: 'Optional document title shown in the header',
                displayOptions: { show: { resource: ['render'], operation: ['markdown'] } },
            },
            {
                displayName: 'Theme',
                name: 'theme',
                type: 'options',
                options: [
                    { name: 'Academic', value: 'academic' },
                    { name: 'Clean', value: 'clean' },
                    { name: 'Executive', value: 'executive' },
                    { name: 'GitHub', value: 'github' },
                ],
                default: 'clean',
                displayOptions: { show: { resource: ['render'], operation: ['markdown'] } },
            },
            {
                displayName: 'Format',
                name: 'documentFormat',
                type: 'options',
                options: [
                    { name: 'PDF', value: 'pdf' },
                    { name: 'PNG', value: 'png' },
                ],
                default: 'pdf',
                displayOptions: { show: { resource: ['render'], operation: ['markdown'] } },
            },
            {
                displayName: 'Slides Source',
                name: 'slidesMode',
                type: 'options',
                noDataExpression: true,
                options: [
                    { name: 'Fields', value: 'fields', description: 'Add each slide in the editor' },
                    { name: 'JSON', value: 'json', description: 'Pass an array of slide objects, for example from an AI node' },
                ],
                default: 'fields',
                displayOptions: { show: { resource: ['render'], operation: ['carousel'] } },
            },
            {
                displayName: 'Slides',
                name: 'slides',
                type: 'fixedCollection',
                typeOptions: { multipleValues: true, sortable: true },
                placeholder: 'Add Slide',
                default: {},
                displayOptions: { show: { resource: ['render'], operation: ['carousel'], slidesMode: ['fields'] } },
                options: [
                    {
                        name: 'slide',
                        displayName: 'Slide',
                        values: [
                            {
                                displayName: 'Headline',
                                name: 'headline',
                                type: 'string',
                                default: '',
                                description: 'Big hook headline (max 200 characters)',
                            },
                            {
                                displayName: 'Badge',
                                name: 'badge',
                                type: 'string',
                                default: '',
                                description: 'Small label above the headline',
                            },
                            {
                                displayName: 'Body',
                                name: 'body',
                                type: 'string',
                                typeOptions: { rows: 3 },
                                default: '',
                            },
                            {
                                displayName: 'Points',
                                name: 'points',
                                type: 'string',
                                typeOptions: { rows: 4 },
                                default: '',
                                description: 'Numbered key points, one per line (up to 6)',
                            },
                            {
                                displayName: 'Image URL',
                                name: 'imageUrl',
                                type: 'string',
                                default: '',
                                placeholder: 'https://example.com/image.png',
                            },
                        ],
                    },
                ],
            },
            {
                displayName: 'Slides (JSON)',
                name: 'slidesJson',
                type: 'json',
                default: '[\n  { "badge": "Tip 1", "headline": "Start with the hook", "points": ["Short", "Specific"] }\n]',
                description: 'Array of slides: { headline, badge?, body?, points?: string[], image_url? }',
                displayOptions: { show: { resource: ['render'], operation: ['carousel'], slidesMode: ['json'] } },
            },
            {
                displayName: 'Author Name',
                name: 'authorName',
                type: 'string',
                default: '',
                displayOptions: { show: { resource: ['render'], operation: ['carousel'] } },
            },
            {
                displayName: 'Author Handle',
                name: 'authorHandle',
                type: 'string',
                default: '',
                placeholder: '@yourname',
                displayOptions: { show: { resource: ['render'], operation: ['carousel'] } },
            },
            {
                displayName: 'Format',
                name: 'carouselFormat',
                type: 'options',
                options: [
                    { name: 'PDF (One Multi-Page Document, 1 Credit)', value: 'pdf' },
                    { name: 'PNG (One Image per Slide, 1 Credit Each)', value: 'png' },
                ],
                default: 'pdf',
                displayOptions: { show: { resource: ['render'], operation: ['carousel'] } },
            },
            {
                displayName: 'Chunk Size',
                name: 'chunkSize',
                type: 'number',
                typeOptions: { minValue: 1, maxValue: MAX_BATCH_CHUNK },
                default: 5,
                description: 'Items per API call. Your plan allows up to 5 (Free), 10 (Starter) or 20 (Growth and Scale).',
                displayOptions: { show: { resource: ['render'], operation: ['batch'] } },
            },
            {
                displayName: 'Include Input Data',
                name: 'includeInputData',
                type: 'boolean',
                default: false,
                description: 'Whether to keep the fields of each input item and add the result under "renderstamp"',
                displayOptions: { show: { resource: ['render'], operation: ['batch'] } },
            },
            {
                displayName: 'Output',
                name: 'output',
                type: 'options',
                noDataExpression: true,
                options: [
                    { name: 'CDN URL (JSON)', value: 'url', description: 'Return a JSON result with a public CDN link' },
                    { name: 'File (Binary Data)', value: 'binary', description: 'Return the file as binary data for the next node' },
                ],
                default: 'url',
                displayOptions: { show: SHOW_SINGLE_RENDERS },
            },
            {
                displayName: 'Put Output File in Field',
                name: 'binaryPropertyName',
                type: 'string',
                required: true,
                default: 'data',
                description: 'Name of the binary field for the file. PNG carousels use <field>_1, <field>_2 and so on.',
                displayOptions: { show: { ...SHOW_SINGLE_RENDERS, output: ['binary'] } },
            },
            {
                displayName: 'Options',
                name: 'options',
                type: 'collection',
                placeholder: 'Add Option',
                default: {},
                displayOptions: { show: { resource: ['render'], operation: ['template', 'html', 'markdown', 'batch'] } },
                options: [
                    {
                        displayName: 'Brand Kit ID',
                        name: 'brandKitId',
                        type: 'string',
                        default: '',
                        description: 'Brand Kit to apply. Leave empty to use the workspace default.',
                    },
                    {
                        displayName: 'Cache',
                        name: 'cache',
                        type: 'boolean',
                        default: true,
                        description: 'Whether to reuse an identical earlier render for free (0 credits)',
                    },
                    {
                        displayName: 'File Name',
                        name: 'fileName',
                        type: 'string',
                        default: '',
                        placeholder: 'invoice-2026-0142.pdf',
                        description: 'File name for binary output (letters, digits, dots, dashes and underscores)',
                        displayOptions: { show: { '/operation': ['template', 'html', 'markdown'] } },
                    },
                    {
                        displayName: 'Full Page',
                        name: 'fullPage',
                        type: 'boolean',
                        default: false,
                        description: 'Not supported yet; the API returns a warning and captures the requested viewport',
                    },
                    {
                        displayName: 'Height',
                        name: 'height',
                        type: 'number',
                        typeOptions: { minValue: 0, maxValue: 2400, numberPrecision: 0 },
                        default: 0,
                        description: 'Viewport height in CSS pixels (0 uses the template size)',
                    },
                    {
                        displayName: 'Landscape',
                        name: 'landscape',
                        type: 'boolean',
                        default: false,
                        description: 'Whether to use landscape orientation for PDF output',
                    },
                    {
                        displayName: 'Margin',
                        name: 'margin',
                        type: 'string',
                        default: '',
                        placeholder: '12mm',
                        description: 'PDF page margin on all sides as a CSS length, such as 12mm, 0.5in or 24px',
                    },
                    {
                        displayName: 'Omit Background',
                        name: 'omitBackground',
                        type: 'boolean',
                        default: false,
                        description: 'Not supported yet; the API returns a warning and renders backgrounds',
                    },
                    {
                        displayName: 'Page Format',
                        name: 'pageFormat',
                        type: 'options',
                        options: [
                            { name: 'A3', value: 'a3' },
                            { name: 'A4', value: 'a4' },
                            { name: 'A5', value: 'a5' },
                            { name: 'Legal', value: 'legal' },
                            { name: 'Letter', value: 'letter' },
                            { name: 'Tabloid', value: 'tabloid' },
                        ],
                        default: 'a4',
                    },
                    {
                        displayName: 'Quality',
                        name: 'quality',
                        type: 'number',
                        typeOptions: { minValue: 0, maxValue: 100, numberPrecision: 0 },
                        default: 0,
                        description: 'JPEG and WebP quality from 1 to 100 (0 uses the default)',
                    },
                    {
                        displayName: 'Scale',
                        name: 'scale',
                        type: 'number',
                        typeOptions: { minValue: 0, maxValue: 2, numberPrecision: 0 },
                        default: 0,
                        description: 'Device scale factor for images: 1 or 2 for Retina (0 uses the default of 2)',
                    },
                    {
                        displayName: 'Template Version',
                        name: 'version',
                        type: 'number',
                        typeOptions: { minValue: 0 },
                        default: 0,
                        description: 'Render a specific version of a custom template (0 uses the latest)',
                        displayOptions: { show: { '/operation': ['template', 'batch'] } },
                    },
                    {
                        displayName: 'Timeout (Ms)',
                        name: 'timeoutMs',
                        type: 'number',
                        typeOptions: { minValue: 0, maxValue: 15000, numberPrecision: 0 },
                        default: 0,
                        description: 'Maximum page-load time in ms; use 0 for default or an integer from 1000 to 15000',
                    },
                    {
                        displayName: 'Variables (JSON)',
                        name: 'dataJson',
                        type: 'json',
                        default: '{}',
                        description: 'Values for {{variables}} used in the HTML',
                        displayOptions: { show: { '/operation': ['html'] } },
                    },
                    {
                        displayName: 'Webhook URL',
                        name: 'webhookUrl',
                        type: 'string',
                        default: '',
                        placeholder: 'https://example.com/hooks/renderstamp',
                        description: 'Public https:// URL that receives a signed batch.completed event per chunk',
                        displayOptions: { show: { '/operation': ['batch'] } },
                    },
                    {
                        displayName: 'Width',
                        name: 'width',
                        type: 'number',
                        typeOptions: { minValue: 0, maxValue: 2400, numberPrecision: 0 },
                        default: 0,
                        description: 'Viewport width in CSS pixels (0 uses the template size)',
                    },
                    {
                        displayName: 'Zero Retention',
                        name: 'zeroRetention',
                        type: 'boolean',
                        default: false,
                        description: 'Whether to stream the file without storing it or the request data (Growth and Scale plans, binary output only)',
                        displayOptions: { show: { '/operation': ['template', 'html', 'markdown'] } },
                    },
                ],
            },
            {
                displayName: 'Options',
                name: 'options',
                type: 'collection',
                placeholder: 'Add Option',
                default: {},
                displayOptions: { show: { resource: ['render'], operation: ['carousel'] } },
                options: [
                    {
                        displayName: 'Brand Kit ID',
                        name: 'brandKitId',
                        type: 'string',
                        default: '',
                        description: 'Brand Kit to apply. Leave empty to use the workspace default.',
                    },
                    {
                        displayName: 'Cache',
                        name: 'cache',
                        type: 'boolean',
                        default: true,
                        description: 'Whether to reuse identical earlier slides for free (0 credits)',
                    },
                ],
            },
            {
                displayName: 'Return All',
                name: 'returnAll',
                type: 'boolean',
                default: false,
                description: 'Whether to return all results or only up to a given limit',
                displayOptions: { show: { resource: ['template'], operation: ['getMany'] } },
            },
            {
                displayName: 'Limit',
                name: 'limit',
                type: 'number',
                typeOptions: { minValue: 1 },
                default: 50,
                description: 'Max number of results to return',
                displayOptions: { show: { resource: ['template'], operation: ['getMany'], returnAll: [false] } },
            },
            {
                displayName: 'Filters',
                name: 'filters',
                type: 'collection',
                placeholder: 'Add Filter',
                default: {},
                displayOptions: { show: { resource: ['template'], operation: ['getMany'] } },
                options: [
                    {
                        displayName: 'Category',
                        name: 'category',
                        type: 'string',
                        default: '',
                        placeholder: 'invoices',
                    },
                    {
                        displayName: 'Include Built-In Templates',
                        name: 'includeBuiltin',
                        type: 'boolean',
                        default: true,
                        description: 'Whether to include the RenderStamp built-in templates',
                    },
                    {
                        displayName: 'Kind',
                        name: 'kind',
                        type: 'options',
                        options: [
                            { name: 'All', value: '' },
                            { name: 'Image', value: 'image' },
                            { name: 'PDF', value: 'pdf' },
                        ],
                        default: '',
                    },
                ],
            },
            {
                displayName: 'Version',
                name: 'version',
                type: 'number',
                typeOptions: { minValue: 0 },
                default: 0,
                description: 'Version of a custom template (0 returns the latest)',
                displayOptions: { show: { resource: ['template'], operation: ['get'] } },
            },
            {
                displayName: 'Simplify',
                name: 'simplify',
                type: 'boolean',
                default: true,
                description: 'Whether to leave out the HTML and CSS source to keep the output small',
                displayOptions: { show: { resource: ['template'] } },
            },
        ],
    };
    methods = {
        loadOptions: {
            async getTemplates() {
                const options = [];
                let cursor = null;
                for (let page = 0; page < MAX_TEMPLATE_PAGES; page++) {
                    const response = await rcRequest.call(this, {
                        method: 'GET',
                        path: '/v1/templates',
                        qs: cursor === null ? { limit: TEMPLATE_PAGE_SIZE } : { limit: TEMPLATE_PAGE_SIZE, cursor },
                    });
                    const parsed = toJson(response.body);
                    const body = isPlainObject(parsed) ? parsed : {};
                    const builtin = page === 0 && Array.isArray(body.builtin) ? body.builtin : [];
                    const custom = Array.isArray(body.items) ? body.items : [];
                    for (const [list, label] of [
                        [custom, 'Custom'],
                        [builtin, 'Built-in'],
                    ]) {
                        for (const template of list) {
                            if (typeof template.id !== 'string')
                                continue;
                            const name = typeof template.name === 'string' ? template.name : template.id;
                            const kind = template.kind === 'pdf' ? 'PDF' : 'Image';
                            const size = typeof template.width === 'number' && typeof template.height === 'number' && template.kind !== 'pdf'
                                ? ` ${template.width}x${template.height}`
                                : '';
                            options.push({
                                name: `${name} (${label} ${kind}${size})`,
                                value: template.id,
                                description: typeof template.description === 'string' ? template.description : undefined,
                            });
                        }
                    }
                    cursor = typeof body.next_cursor === 'string' && body.next_cursor.length > 0 ? body.next_cursor : null;
                    if (cursor === null)
                        break;
                }
                return options;
            },
        },
    };
    async execute() {
        const items = this.getInputData();
        const resource = this.getNodeParameter('resource', 0);
        const operation = this.getNodeParameter('operation', 0);
        if (resource === 'render' && operation === 'batch') {
            return [await renderBatch(this, items)];
        }
        const returnData = [];
        for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
            try {
                const item = items[itemIndex];
                let output;
                if (resource === 'render' && operation === 'template')
                    output = await renderTemplate(this, itemIndex, item);
                else if (resource === 'render' && operation === 'html')
                    output = await renderHtml(this, itemIndex);
                else if (resource === 'render' && operation === 'markdown')
                    output = await renderMarkdown(this, itemIndex);
                else if (resource === 'render' && operation === 'carousel')
                    output = await renderCarousel(this, itemIndex);
                else if (resource === 'template' && operation === 'getMany')
                    output = await listTemplatesOperation(this, itemIndex);
                else if (resource === 'template' && operation === 'get')
                    output = await getTemplateOperation(this, itemIndex);
                else if (resource === 'account' && operation === 'getUsage')
                    output = await getUsageOperation(this, itemIndex);
                else {
                    throw new n8n_workflow_1.NodeOperationError(this.getNode(), `The operation "${operation}" is not supported for "${resource}".`, {
                        itemIndex,
                    });
                }
                returnData.push(...output);
            }
            catch (error) {
                if (this.continueOnFail()) {
                    returnData.push({ json: { error: error.message }, pairedItem: { item: itemIndex } });
                    continue;
                }
                throw toNodeError(this, error, itemIndex);
            }
        }
        return [returnData];
    }
}
exports.RenderStamp = RenderStamp;
