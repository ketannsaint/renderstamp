/**
 * RenderStamp n8n node (programmatic style).
 *
 * Resources and operations:
 *   Render    Template   POST /v1/render            template + data -> PDF / PNG / JPEG / WebP
 *             HTML       POST /v1/render/html       raw HTML + CSS
 *             Markdown   POST /v1/render/markdown   Markdown -> themed PDF or PNG
 *             Carousel   POST /v1/render/carousel   1-10 slides -> one PDF or one PNG per slide
 *             Batch      POST /v1/render/batch      many input items -> one call per chunk
 *   Template  Get Many   GET  /v1/templates         built-in + workspace templates
 *             Get        GET  /v1/templates/:id     one template with its variables schema
 *   Account   Get Usage  GET  /v1/usage             credits used / remaining and plan limits
 *
 * Every render operation returns either the CDN URL as JSON (default) or the
 * file itself as n8n binary data, so the next node (Gmail, Slack, S3, Drive)
 * can attach or upload it directly.
 *
 * Programmatic style is used because binary output, chunked batching, per
 * item data building and API error envelopes do not map onto declarative
 * routing. The package has no runtime dependencies: only n8n-workflow (a
 * peer dependency provided by n8n) is imported.
 */
import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	UserError,
	jsonParse,
	sleep,
	type IDataObject,
	type IExecuteFunctions,
	type IHttpRequestMethods,
	type IHttpRequestOptions,
	type ILoadOptionsFunctions,
	type INodeExecutionData,
	type INodePropertyOptions,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';

/* ================================================================== */
/* Constants                                                           */
/* ================================================================== */

const CREDENTIAL_NAME = 'renderStampApi';
const REQUEST_TIMEOUT_MS = 120_000;
const MAX_RETRIES = 2;
const MAX_RETRY_WAIT_SECONDS = 30;
/** Short-lived limits worth one automatic retry (quota and daily capacity are not). */
const RETRYABLE_CODES = new Set(['RATE_LIMITED', 'UPSTREAM_RATE_LIMITED']);
const MAX_BATCH_CHUNK = 20;
const MAX_CAROUSEL_SLIDES = 10;
const MAX_CAROUSEL_POINTS = 6;
const TEMPLATE_PAGE_SIZE = 100;
const MAX_TEMPLATE_PAGES = 50;
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
/** What 'Simplify' keeps of a template: n8n asks for at most ten fields. */
const SIMPLE_TEMPLATE_FIELDS = ['id', 'name', 'slug', 'description', 'kind', 'category', 'default_format', 'version', 'variables_schema', 'sample_data'];

const FORMAT_EXTENSIONS: Readonly<Record<string, string>> = {
	pdf: 'pdf',
	png: 'png',
	jpeg: 'jpg',
	webp: 'webp',
};

const FORMAT_MIME_TYPES: Readonly<Record<string, string>> = {
	pdf: 'application/pdf',
	png: 'image/png',
	jpeg: 'image/jpeg',
	webp: 'image/webp',
};

type OutputMode = 'url' | 'binary';

interface ApiResponse {
	statusCode: number;
	headers: Record<string, string>;
	body: unknown;
}

interface ApiRequest {
	method: IHttpRequestMethods;
	path: string;
	body?: IDataObject;
	qs?: IDataObject;
	/** Return the raw bytes (response_type "binary"). */
	binary?: boolean;
	itemIndex?: number;
}

type RequestContext = IExecuteFunctions | ILoadOptionsFunctions;

/* ================================================================== */
/* Generic helpers                                                     */
/* ================================================================== */

function isPlainObject(value: unknown): value is IDataObject {
	if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
	const prototype: unknown = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

function normalizeBaseUrl(context: RequestContext, raw: unknown): string {
	const text = typeof raw === 'string' ? raw.trim().replace(/\/+$/, '').replace(/\/v1$/i, '') : '';
	let url: URL;
	try {
		url = new URL(text);
	} catch {
		throw new NodeOperationError(context.getNode(), 'The RenderStamp credential has an invalid Base URL.', {
			description: 'Use the root URL of your deployment, for example https://renderstamp.com',
		});
	}
	const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
	if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) {
		throw new NodeOperationError(context.getNode(), 'The RenderStamp Base URL must use https://.', {
			description: 'Plain http:// is only allowed for localhost during development.',
		});
	}
	return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
}

function lowerCaseHeaders(headers: unknown): Record<string, string> {
	const result: Record<string, string> = {};
	if (!isPlainObject(headers)) return result;
	for (const [key, value] of Object.entries(headers)) {
		if (typeof value === 'string') result[key.toLowerCase()] = value;
		else if (typeof value === 'number') result[key.toLowerCase()] = String(value);
		else if (Array.isArray(value) && typeof value[0] === 'string') result[key.toLowerCase()] = value[0];
	}
	return result;
}

function toBuffer(body: unknown): Buffer {
	if (Buffer.isBuffer(body)) return body;
	if (body instanceof ArrayBuffer) return Buffer.from(body);
	if (ArrayBuffer.isView(body)) return Buffer.from(body.buffer, body.byteOffset, body.byteLength);
	if (typeof body === 'string') return Buffer.from(body, 'utf8');
	return Buffer.alloc(0);
}

/** Parses a JSON body that may arrive as an object, string or bytes. */
function toJson(body: unknown): unknown {
	if (isPlainObject(body) || Array.isArray(body)) return body;
	const text = typeof body === 'string' ? body : toBuffer(body).toString('utf8');
	if (text.trim().length === 0) return {};
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return { raw: text.slice(0, 2000) };
	}
}

function retryAfterSeconds(headers: Record<string, string>, details: unknown): number | null {
	const header = headers['retry-after'];
	if (header !== undefined && /^\d{1,6}$/.test(header.trim())) return Number.parseInt(header.trim(), 10);
	if (isPlainObject(details) && typeof details.retry_after_seconds === 'number') return details.retry_after_seconds;
	return null;
}

/** Sets a value at a dotted path ("client.name"), creating objects on the way. */
function setPath(target: IDataObject, path: string, value: unknown): void {
	const parts = path.split('.').map((part) => part.trim());
	if (parts.some((part) => part.length === 0 || BLOCKED_KEYS.has(part))) {
		throw new UserError(`'${path}' is not a valid field name. Use letters, numbers and dots, such as client.name.`);
	}
	let cursor: IDataObject = target;
	for (let index = 0; index < parts.length - 1; index++) {
		const key = parts[index] as string;
		const next = cursor[key];
		if (!isPlainObject(next)) {
			cursor[key] = {};
		}
		cursor = cursor[key] as IDataObject;
	}
	cursor[parts[parts.length - 1] as string] = value as IDataObject[keyof IDataObject];
}

function fileNameFromDisposition(disposition: string | undefined): string | null {
	if (disposition === undefined) return null;
	const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
	if (match === null) return null;
	const name = decodeURIComponent(match[1] as string).replace(/[\\/:*?"<>|]+/g, '_').trim();
	return name.length > 0 ? name : null;
}

function withExtension(name: string, format: string): string {
	const extension = FORMAT_EXTENSIONS[format] ?? format;
	return name.toLowerCase().endsWith(`.${extension}`) ? name : `${name}.${extension}`;
}

/** Wraps any thrown value in the n8n error type the editor knows how to display. */
function toNodeError(context: RequestContext, error: unknown, itemIndex: number): NodeApiError | NodeOperationError {
	if (error instanceof NodeApiError || error instanceof NodeOperationError) return error;
	return new NodeOperationError(context.getNode(), error instanceof Error ? error : new Error(String(error)), { itemIndex });
}

/* ================================================================== */
/* HTTP                                                                */
/* ================================================================== */

function apiErrorFromResponse(context: RequestContext, response: ApiResponse, itemIndex: number | undefined): NodeApiError {
	const parsed = toJson(response.body);
	const envelope = isPlainObject(parsed) && isPlainObject(parsed.error) ? parsed.error : {};
	const code = typeof envelope.code === 'string' ? envelope.code : `HTTP_${response.statusCode}`;
	const message =
		typeof envelope.message === 'string' && envelope.message.length > 0
			? envelope.message
			: `RenderStamp returned HTTP ${response.statusCode}.`;
	const requestId = typeof envelope.request_id === 'string' ? envelope.request_id : response.headers['x-request-id'];
	const hints: Record<string, string> = {
		UNAUTHORIZED: 'Check the API key in the RenderStamp credential.',
		QUOTA_EXCEEDED: 'The monthly credit quota is used up. Upgrade the plan or wait for the next period.',
		PLAN_UPGRADE_REQUIRED: 'This feature needs a higher RenderStamp plan.',
		PLAN_LIMIT_REACHED: 'Lower the chunk size or upgrade the plan.',
		VALIDATION_ERROR: 'Check the node parameters and the data sent to the template.',
		NOT_FOUND: 'Check the template ID. Custom templates need a key from the same workspace.',
	};
	const descriptionParts = [hints[code], requestId !== undefined ? `Request ID: ${requestId}` : undefined].filter(
		(part): part is string => part !== undefined,
	);
	const errorResponse: JsonObject = {
		code,
		message,
		httpCode: String(response.statusCode),
	};
	if (requestId !== undefined) errorResponse.request_id = requestId;
	if (isPlainObject(envelope.details)) errorResponse.details = envelope.details as JsonObject;
	return new NodeApiError(context.getNode(), errorResponse, {
		message: `${code}: ${message}`,
		description: descriptionParts.join(' '),
		httpCode: String(response.statusCode),
		itemIndex,
	});
}

async function rcRequest(this: RequestContext, request: ApiRequest): Promise<ApiResponse> {
	const credentials = await this.getCredentials(CREDENTIAL_NAME);
	const baseUrl = normalizeBaseUrl(this, credentials.baseUrl);
	const options: IHttpRequestOptions = {
		method: request.method,
		url: `${baseUrl}${request.path}`,
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
		timeout: REQUEST_TIMEOUT_MS,
		headers: { 'User-Agent': 'n8n-nodes-renderstamp' },
	};
	if (request.qs !== undefined) options.qs = request.qs;
	if (request.body !== undefined) {
		options.body = request.body;
		options.headers = { ...options.headers, 'Content-Type': 'application/json' };
	}
	if (request.binary === true) {
		options.encoding = 'arraybuffer';
		options.json = false;
		if (request.body !== undefined) options.body = JSON.stringify(request.body);
		options.headers = { ...options.headers, Accept: '*/*' };
	} else {
		options.json = true;
		options.headers = { ...options.headers, Accept: 'application/json' };
	}

	for (let attempt = 0; ; attempt++) {
		const raw = (await this.helpers.httpRequestWithAuthentication.call(this, CREDENTIAL_NAME, options)) as IDataObject;
		const response: ApiResponse = {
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
				await sleep(Math.max(1, wait) * 1000);
				continue;
			}
		}
		throw apiErrorFromResponse(this, response, request.itemIndex);
	}
}

/* ================================================================== */
/* Parameter readers                                                   */
/* ================================================================== */

function readJsonObject(context: IExecuteFunctions, name: string, itemIndex: number): IDataObject {
	const value = context.getNodeParameter(name, itemIndex, {}) as unknown;
	let parsed: unknown = value;
	if (typeof value === 'string') {
		if (value.trim().length === 0) return {};
		try {
			parsed = jsonParse(value);
		} catch {
			throw new NodeOperationError(context.getNode(), `'${name}' is not valid JSON. Check for missing quotes or commas.`, { itemIndex });
		}
	}
	if (!isPlainObject(parsed)) {
		throw new NodeOperationError(context.getNode(), `'${name}' must be a JSON object, for example {"title": "Hello"}.`, {
			itemIndex,
		});
	}
	return parsed;
}

/** Template variables for one item, from JSON, key/value fields or the input item. */
function readTemplateData(context: IExecuteFunctions, itemIndex: number, inputJson: IDataObject): IDataObject {
	const mode = context.getNodeParameter('dataMode', itemIndex, 'json') as string;
	if (mode === 'input') {
		return { ...inputJson };
	}
	if (mode === 'fields') {
		const fields = context.getNodeParameter('dataFields.field', itemIndex, []) as Array<{ name?: string; value?: unknown }>;
		const data: IDataObject = {};
		for (const field of fields) {
			const name = typeof field.name === 'string' ? field.name.trim() : '';
			if (name.length === 0) continue;
			try {
				setPath(data, name, field.value ?? '');
			} catch (error) {
				throw new NodeOperationError(context.getNode(), (error as Error).message, { itemIndex });
			}
		}
		return data;
	}
	return readJsonObject(context, 'dataJson', itemIndex);
}

function readIntegerOption(raw: IDataObject, name: string, minimum: number, maximum: number): number | undefined {
	const value = raw[name];
	if (typeof value !== 'number' || value === 0) return undefined;
	if (!Number.isInteger(value) || value < minimum || value > maximum) {
		throw new UserError(`Option '${name}' must be an integer from ${minimum} to ${maximum}, or 0 to use the default.`);
	}
	return value;
}

/** Maps the node's "Options" collection onto the API's options object. */
function buildRenderOptions(raw: IDataObject): IDataObject | undefined {
	const options: IDataObject = {};
	const width = readIntegerOption(raw, 'width', 1, 2400);
	const height = readIntegerOption(raw, 'height', 1, 2400);
	const scale = readIntegerOption(raw, 'scale', 1, 2);
	const quality = readIntegerOption(raw, 'quality', 1, 100);
	const timeout = readIntegerOption(raw, 'timeoutMs', 1000, 15000);
	if (width !== undefined) options.width = width;
	if (height !== undefined) options.height = height;
	if (scale !== undefined) options.scale = scale;
	if (quality !== undefined) options.quality = quality;
	if (typeof raw.pageFormat === 'string' && raw.pageFormat.length > 0) options.page_format = raw.pageFormat;
	if (typeof raw.landscape === 'boolean') options.landscape = raw.landscape;
	if (typeof raw.margin === 'string' && raw.margin.trim().length > 0) {
		const margin = raw.margin.trim();
		options.margin = { top: margin, right: margin, bottom: margin, left: margin };
	}
	if (typeof raw.omitBackground === 'boolean') options.omit_background = raw.omitBackground;
	if (typeof raw.fullPage === 'boolean') options.full_page = raw.fullPage;
	if (timeout !== undefined) options.timeout_ms = timeout;
	if (typeof raw.fileName === 'string' && raw.fileName.trim().length > 0) {
		options.filename = raw.fileName.trim().replace(/[^A-Za-z0-9._-]+/g, '-').slice(0, 120);
	}
	return Object.keys(options).length > 0 ? options : undefined;
}

/** Shared request fields (brand kit, cache, zero retention) from the "Options" collection. */
function applyCommonOptions(body: IDataObject, raw: IDataObject, output: OutputMode): void {
	if (typeof raw.brandKitId === 'string' && raw.brandKitId.trim().length > 0) body.brand_kit_id = raw.brandKitId.trim();
	if (typeof raw.cache === 'boolean') body.cache = raw.cache;
	if (raw.zeroRetention === true) {
		if (output !== 'binary') {
			throw new UserError("Set 'Output' to 'File (Binary Data)' to use 'Zero Retention', because no CDN URL is stored.");
		}
		body.zero_retention = true;
	}
}

/* ================================================================== */
/* Result builders                                                     */
/* ================================================================== */

async function binaryResult(
	context: IExecuteFunctions,
	response: ApiResponse,
	format: string,
	binaryPropertyName: string,
	itemIndex: number,
): Promise<INodeExecutionData> {
	const bytes = toBuffer(response.body);
	if (bytes.byteLength === 0) {
		throw new NodeOperationError(context.getNode(), 'RenderStamp returned an empty file.', { itemIndex });
	}
	const headers = response.headers;
	const mimeType = (headers['content-type'] ?? FORMAT_MIME_TYPES[format] ?? 'application/octet-stream').split(';')[0]?.trim() ?? 'application/octet-stream';
	const renderId = headers['x-render-id'] ?? 'render';
	const resolvedFormat = Object.keys(FORMAT_MIME_TYPES).find((key) => FORMAT_MIME_TYPES[key] === mimeType) ?? format;
	const fileName = withExtension(fileNameFromDisposition(headers['content-disposition']) ?? `renderstamp-${renderId}`, resolvedFormat);
	const binary = await context.helpers.prepareBinaryData(bytes, fileName, mimeType);
	const json: IDataObject = {
		id: renderId,
		format: resolvedFormat,
		mime_type: mimeType,
		file_name: fileName,
		size_bytes: bytes.byteLength,
		cached: headers['x-cache'] === 'HIT',
	};
	if (headers['x-render-ms'] !== undefined) json.render_ms = Number(headers['x-render-ms']);
	if (headers['x-render-warnings'] !== undefined) {
		try {
			const parsed: unknown = jsonParse(decodeURIComponent(headers['x-render-warnings']));
			if (Array.isArray(parsed) && parsed.every((warning) => typeof warning === 'string')) json.warnings = parsed;
		} catch {
			/* Ignore malformed warning metadata; the binary response itself is valid. */
		}
	}
	if (headers['x-credits-used'] !== undefined) json.credits_used = Number(headers['x-credits-used']);
	if (headers['x-credits-remaining'] !== undefined) json.credits_remaining = Number(headers['x-credits-remaining']);
	return { json, binary: { [binaryPropertyName]: binary }, pairedItem: { item: itemIndex } };
}

function jsonResult(response: ApiResponse, itemIndex: number): INodeExecutionData {
	const parsed = toJson(response.body);
	return { json: isPlainObject(parsed) ? parsed : { result: parsed as IDataObject[keyof IDataObject] }, pairedItem: { item: itemIndex } };
}

/** Sends a single-artifact render request and returns JSON or binary output. */
async function singleRender(
	context: IExecuteFunctions,
	path: string,
	body: IDataObject,
	format: string,
	output: OutputMode,
	itemIndex: number,
): Promise<INodeExecutionData> {
	if (output === 'binary') {
		const binaryPropertyName = (context.getNodeParameter('binaryPropertyName', itemIndex, 'data') as string).trim() || 'data';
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

/* ================================================================== */
/* Operations                                                          */
/* ================================================================== */

async function renderTemplate(context: IExecuteFunctions, itemIndex: number, item: INodeExecutionData): Promise<INodeExecutionData[]> {
	const templateId = (context.getNodeParameter('templateId', itemIndex) as string).trim();
	if (templateId.length === 0) {
		throw new NodeOperationError(context.getNode(), "Choose a template in 'Template Name or ID'.", { itemIndex });
	}
	const format = context.getNodeParameter('format', itemIndex, '') as string;
	const output = context.getNodeParameter('output', itemIndex, 'url') as OutputMode;
	const rawOptions = context.getNodeParameter('options', itemIndex, {}) as IDataObject;
	const body: IDataObject = { template_id: templateId, data: readTemplateData(context, itemIndex, item.json) };
	if (format.length > 0) body.format = format;
	const version = readIntegerOption(rawOptions, 'version', 1, Number.MAX_SAFE_INTEGER);
	if (version !== undefined) body.version = version;
	applyCommonOptions(body, rawOptions, output);
	const renderOptions = buildRenderOptions(rawOptions);
	if (renderOptions !== undefined) body.options = renderOptions;
	return [await singleRender(context, '/v1/render', body, format.length > 0 ? format : 'pdf', output, itemIndex)];
}

async function renderHtml(context: IExecuteFunctions, itemIndex: number): Promise<INodeExecutionData[]> {
	const html = context.getNodeParameter('html', itemIndex) as string;
	if (html.trim().length === 0) {
		throw new NodeOperationError(context.getNode(), "Enter the markup in 'HTML'.", { itemIndex });
	}
	const css = context.getNodeParameter('css', itemIndex, '') as string;
	const format = context.getNodeParameter('htmlFormat', itemIndex, 'pdf') as string;
	const output = context.getNodeParameter('output', itemIndex, 'url') as OutputMode;
	const rawOptions = context.getNodeParameter('options', itemIndex, {}) as IDataObject;
	const body: IDataObject = { html, format };
	if (css.trim().length > 0) body.css = css;
	if (typeof rawOptions.dataJson === 'string' && rawOptions.dataJson.trim().length > 0) {
		let data: unknown;
		try {
			data = jsonParse(rawOptions.dataJson);
		} catch {
			throw new NodeOperationError(context.getNode(), "'Variables (JSON)' is not valid JSON. Check for missing quotes or commas.", { itemIndex });
		}
		if (!isPlainObject(data)) {
			throw new NodeOperationError(context.getNode(), "'Variables (JSON)' must be a JSON object.", { itemIndex });
		}
		body.data = data;
	}
	applyCommonOptions(body, rawOptions, output);
	const renderOptions = buildRenderOptions(rawOptions);
	if (renderOptions !== undefined) body.options = renderOptions;
	return [await singleRender(context, '/v1/render/html', body, format, output, itemIndex)];
}

async function renderEInvoice(context: IExecuteFunctions, itemIndex: number): Promise<INodeExecutionData[]> {
	const standard = context.getNodeParameter('einvoiceStandard', itemIndex, 'factur-x') as string;
	const rawInvoice = context.getNodeParameter('invoiceJson', itemIndex, '{}') as unknown;
	const output = context.getNodeParameter('output', itemIndex, 'url') as OutputMode;
	const zeroRetention = context.getNodeParameter('einvoiceZeroRetention', itemIndex, false) as boolean;
	let invoice: unknown = rawInvoice;
	if (typeof rawInvoice === 'string') {
		try {
			invoice = jsonParse(rawInvoice);
		} catch {
			throw new NodeOperationError(context.getNode(), "'Invoice (JSON)' is not valid JSON. Check for missing quotes or commas.", { itemIndex });
		}
	}
	if (!isPlainObject(invoice)) {
		throw new NodeOperationError(context.getNode(), "'Invoice (JSON)' must be a JSON object.", { itemIndex });
	}
	const body: IDataObject = { invoice, standard };
	applyCommonOptions(body, { zeroRetention }, output);
	return [await singleRender(context, '/v1/render/einvoice', body, standard === 'xrechnung_xml' ? 'xml' : 'pdf', output, itemIndex)];
}

async function renderMarkdown(context: IExecuteFunctions, itemIndex: number): Promise<INodeExecutionData[]> {
	const markdown = context.getNodeParameter('markdown', itemIndex) as string;
	if (markdown.trim().length === 0) {
		throw new NodeOperationError(context.getNode(), "Enter the text in 'Markdown'.", { itemIndex });
	}
	const title = (context.getNodeParameter('title', itemIndex, '') as string).trim();
	const theme = context.getNodeParameter('theme', itemIndex, 'clean') as string;
	const format = context.getNodeParameter('documentFormat', itemIndex, 'pdf') as string;
	const output = context.getNodeParameter('output', itemIndex, 'url') as OutputMode;
	const rawOptions = context.getNodeParameter('options', itemIndex, {}) as IDataObject;
	const body: IDataObject = { markdown, theme, format };
	if (title.length > 0) body.title = title;
	applyCommonOptions(body, rawOptions, output);
	const renderOptions = buildRenderOptions(rawOptions);
	if (renderOptions !== undefined) body.options = renderOptions;
	return [await singleRender(context, '/v1/render/markdown', body, format, output, itemIndex)];
}

function readSlides(context: IExecuteFunctions, itemIndex: number): IDataObject[] {
	const mode = context.getNodeParameter('slidesMode', itemIndex, 'fields') as string;
	let slides: IDataObject[] = [];
	if (mode === 'json') {
		const raw = context.getNodeParameter('slidesJson', itemIndex, '[]') as unknown;
		let parsed: unknown = raw;
		if (typeof raw === 'string') {
			try {
				parsed = jsonParse(raw);
			} catch {
				throw new NodeOperationError(context.getNode(), "'Slides (JSON)' is not valid JSON. Check for missing quotes or commas.", { itemIndex });
			}
		}
		if (!Array.isArray(parsed) || !parsed.every((slide) => isPlainObject(slide))) {
			throw new NodeOperationError(context.getNode(), "'Slides (JSON)' must be an array of slide objects.", { itemIndex });
		}
		slides = parsed as IDataObject[];
	} else {
		const entries = context.getNodeParameter('slides.slide', itemIndex, []) as IDataObject[];
		slides = entries.map((entry) => {
			const slide: IDataObject = { headline: typeof entry.headline === 'string' ? entry.headline : '' };
			if (typeof entry.badge === 'string' && entry.badge.trim().length > 0) slide.badge = entry.badge.trim();
			if (typeof entry.body === 'string' && entry.body.trim().length > 0) slide.body = entry.body;
			if (typeof entry.points === 'string' && entry.points.trim().length > 0) {
				slide.points = entry.points
					.split(/\r?\n/)
					.map((point) => point.trim())
					.filter((point) => point.length > 0)
					.slice(0, MAX_CAROUSEL_POINTS);
			}
			if (typeof entry.imageUrl === 'string' && entry.imageUrl.trim().length > 0) slide.image_url = entry.imageUrl.trim();
			return slide;
		});
	}
	if (slides.length === 0 || slides.length > MAX_CAROUSEL_SLIDES) {
		throw new NodeOperationError(context.getNode(), `A carousel needs 1 to ${MAX_CAROUSEL_SLIDES} slides (got ${slides.length}).`, {
			itemIndex,
		});
	}
	slides.forEach((slide, index) => {
		if (typeof slide.headline !== 'string' || slide.headline.trim().length === 0) {
			throw new NodeOperationError(context.getNode(), `Slide ${index + 1} needs a headline.`, { itemIndex });
		}
	});
	return slides;
}

async function renderCarousel(context: IExecuteFunctions, itemIndex: number): Promise<INodeExecutionData[]> {
	const slides = readSlides(context, itemIndex);
	const format = context.getNodeParameter('carouselFormat', itemIndex, 'pdf') as 'pdf' | 'png';
	const output = context.getNodeParameter('output', itemIndex, 'url') as OutputMode;
	const rawOptions = context.getNodeParameter('options', itemIndex, {}) as IDataObject;
	const body: IDataObject = { slides, format };
	const authorName = (context.getNodeParameter('authorName', itemIndex, '') as string).trim();
	const authorHandle = (context.getNodeParameter('authorHandle', itemIndex, '') as string).trim();
	if (authorName.length > 0) body.author_name = authorName;
	if (authorHandle.length > 0) body.author_handle = authorHandle;
	if (typeof rawOptions.brandKitId === 'string' && rawOptions.brandKitId.trim().length > 0) body.brand_kit_id = rawOptions.brandKitId.trim();
	if (typeof rawOptions.cache === 'boolean') body.cache = rawOptions.cache;

	if (format === 'pdf') {
		return [await singleRender(context, '/v1/render/carousel', body, 'pdf', output, itemIndex)];
	}
	if (output === 'url') {
		const response = await rcRequest.call(context, { method: 'POST', path: '/v1/render/carousel', body: { ...body, response_type: 'url' }, itemIndex });
		return [jsonResult(response, itemIndex)];
	}
	// PNG slides as files: the API returns base64 for each slide in one JSON response.
	const binaryPropertyName = (context.getNodeParameter('binaryPropertyName', itemIndex, 'data') as string).trim() || 'data';
	const response = await rcRequest.call(context, { method: 'POST', path: '/v1/render/carousel', body: { ...body, response_type: 'base64' }, itemIndex });
	const parsed = toJson(response.body);
	if (!isPlainObject(parsed) || !Array.isArray(parsed.slides)) {
		throw new NodeOperationError(context.getNode(), 'RenderStamp returned an unexpected carousel response.', { itemIndex });
	}
	const binary: Record<string, Awaited<ReturnType<IExecuteFunctions['helpers']['prepareBinaryData']>>> = {};
	const summary: IDataObject[] = [];
	for (const entry of parsed.slides as unknown[]) {
		if (!isPlainObject(entry)) continue;
		const slideNumber = typeof entry.index === 'number' ? entry.index + 1 : summary.length + 1;
		const key = `${binaryPropertyName}_${slideNumber}`;
		if (typeof entry.base64 === 'string' && entry.base64.length > 0) {
			binary[key] = await context.helpers.prepareBinaryData(
				Buffer.from(entry.base64, 'base64'),
				`carousel-slide-${slideNumber}.png`,
				typeof entry.mime_type === 'string' ? entry.mime_type : 'image/png',
			);
		}
		summary.push({
			index: entry.index as number,
			id: entry.id as string,
			url: entry.url as string,
			render_ms: entry.render_ms as number,
			cached: entry.cached as boolean,
			binary_property: binary[key] !== undefined ? key : null,
		});
	}
	const json: IDataObject = {
		format: 'png',
		slides: summary,
		credits_used: parsed.credits_used as number,
		credits_remaining: parsed.credits_remaining as number,
	};
	if (Array.isArray(parsed.failed)) json.failed = parsed.failed as IDataObject[];
	return [{ json, binary, pairedItem: { item: itemIndex } }];
}

/**
 * Batch: every input item becomes one entry of POST /v1/render/batch. Items
 * are sent in chunks (the plan allows 5 / 10 / 20 per call). Template, format
 * and options are read from the first item of each chunk; data is per item.
 */
async function renderBatch(context: IExecuteFunctions, items: INodeExecutionData[]): Promise<INodeExecutionData[]> {
	const chunkSize = Math.min(MAX_BATCH_CHUNK, Math.max(1, Math.floor(context.getNodeParameter('chunkSize', 0, 5) as number)));
	const results: INodeExecutionData[] = [];
	for (let start = 0; start < items.length; start += chunkSize) {
		const indexes = Array.from({ length: Math.min(chunkSize, items.length - start) }, (_, offset) => start + offset);
		const first = indexes[0] as number;
		const templateId = (context.getNodeParameter('templateId', first) as string).trim();
		if (templateId.length === 0) {
			throw new NodeOperationError(context.getNode(), "Choose a template in 'Template Name or ID'.", { itemIndex: first });
		}
		const format = context.getNodeParameter('format', first, '') as string;
		const rawOptions = context.getNodeParameter('options', first, {}) as IDataObject;
		const includeInput = context.getNodeParameter('includeInputData', first, false) as boolean;
		const dataByItem: IDataObject[] = [];
		const prepared: number[] = [];
		for (const itemIndex of indexes) {
			try {
				dataByItem.push(readTemplateData(context, itemIndex, (items[itemIndex] as INodeExecutionData).json));
				prepared.push(itemIndex);
			} catch (error) {
				if (!context.continueOnFail()) throw toNodeError(context, error, itemIndex);
				results.push({ json: { error: (error as Error).message }, pairedItem: { item: itemIndex } });
			}
		}
		if (prepared.length === 0) continue;
		const body: IDataObject = { template_id: templateId, items: dataByItem };
		if (format.length > 0) body.format = format;
		if (typeof rawOptions.version === 'number' && rawOptions.version > 0) body.version = rawOptions.version;
		if (typeof rawOptions.brandKitId === 'string' && rawOptions.brandKitId.trim().length > 0) body.brand_kit_id = rawOptions.brandKitId.trim();
		if (typeof rawOptions.cache === 'boolean') body.cache = rawOptions.cache;
		if (typeof rawOptions.webhookUrl === 'string' && rawOptions.webhookUrl.trim().length > 0) body.webhook_url = rawOptions.webhookUrl.trim();
		const renderOptions = buildRenderOptions(rawOptions);
		if (renderOptions !== undefined) body.options = renderOptions;

		let parsed: unknown;
		try {
			const response = await rcRequest.call(context, { method: 'POST', path: '/v1/render/batch', body, itemIndex: first });
			parsed = toJson(response.body);
		} catch (error) {
			if (!context.continueOnFail()) throw toNodeError(context, error, first);
			for (const itemIndex of prepared) {
				results.push({ json: { error: (error as Error).message }, pairedItem: { item: itemIndex } });
			}
			continue;
		}
		const job = isPlainObject(parsed) ? parsed : {};
		const jobResults = Array.isArray(job.results) ? (job.results as unknown[]) : [];
		const byIndex = new Map<number, IDataObject>();
		for (const entry of jobResults) {
			if (isPlainObject(entry) && typeof entry.index === 'number') byIndex.set(entry.index, entry);
		}
		const failures: string[] = [];
		prepared.forEach((itemIndex, position) => {
			const entry = byIndex.get(position) ?? { index: position, status: 'failed', error: 'MISSING_RESULT: No result was returned for this item.' };
			const result: IDataObject = { ...entry, index: itemIndex, job_id: job.job_id ?? null };
			const failed = result.status !== 'succeeded';
			if (failed) {
				result.error = batchItemError(result);
				failures.push(`item ${itemIndex + 1}: ${result.error as string}`);
			}
			const json: IDataObject = includeInput ? { ...(items[itemIndex] as INodeExecutionData).json, renderstamp: result } : result;
			if (failed && context.continueOnFail()) {
				json.error = result.error;
			}
			results.push({ json, pairedItem: { item: itemIndex } });
		});
		if (failures.length > 0 && !context.continueOnFail()) {
			throw new NodeOperationError(context.getNode(), `${failures.length} of ${prepared.length} batch items failed.`, {
				itemIndex: first,
				description: `${failures.slice(0, 5).join('; ')}. Turn on \'Continue On Fail\' in the node settings to keep the successful results.`,
			});
		}
	}
	return results;
}

/** Human-readable reason for a failed batch item (BatchItemResult.error or code + message). */
function batchItemError(result: IDataObject): string {
	if (typeof result.error === 'string' && result.error.length > 0) return result.error;
	const code = typeof result.error_code === 'string' ? result.error_code : 'RENDER_FAILED';
	const message = typeof result.error_message === 'string' && result.error_message.length > 0 ? result.error_message : 'Render failed.';
	return `${code}: ${message}`;
}

function simplifyTemplate(template: IDataObject): IDataObject {
	// GET /v1/templates/:id may wrap the template; the list returns it bare.
	const source = isPlainObject(template.template) ? template.template : template;
	return Object.fromEntries(SIMPLE_TEMPLATE_FIELDS.filter((key) => source[key] !== undefined).map((key) => [key, source[key]]));
}

async function listTemplatesOperation(context: IExecuteFunctions, itemIndex: number): Promise<INodeExecutionData[]> {
	const returnAll = context.getNodeParameter('returnAll', itemIndex, false) as boolean;
	const limit = returnAll ? Number.POSITIVE_INFINITY : (context.getNodeParameter('limit', itemIndex, 50) as number);
	const filters = context.getNodeParameter('filters', itemIndex, {}) as IDataObject;
	const simplify = context.getNodeParameter('simplify', itemIndex, true) as boolean;
	const qs: IDataObject = { limit: TEMPLATE_PAGE_SIZE };
	if (typeof filters.kind === 'string' && filters.kind.length > 0) qs.kind = filters.kind;
	if (typeof filters.category === 'string' && filters.category.trim().length > 0) qs.category = filters.category.trim();
	if (filters.includeBuiltin === false) qs.include_builtin = 'false';
	const templates: IDataObject[] = [];
	let cursor: string | null = null;
	for (let page = 0; page < MAX_TEMPLATE_PAGES && templates.length < limit; page++) {
		const response = await rcRequest.call(context, {
			method: 'GET',
			path: '/v1/templates',
			qs: cursor === null ? qs : { ...qs, cursor },
			itemIndex,
		});
		const parsed = toJson(response.body);
		const body = isPlainObject(parsed) ? parsed : {};
		const builtin = Array.isArray(body.builtin) ? (body.builtin as IDataObject[]) : [];
		const custom = Array.isArray(body.items) ? (body.items as IDataObject[]) : [];
		templates.push(...(page === 0 ? builtin : []), ...custom);
		cursor = typeof body.next_cursor === 'string' && body.next_cursor.length > 0 ? body.next_cursor : null;
		if (cursor === null) break;
	}
	return templates
		.slice(0, Number.isFinite(limit) ? limit : undefined)
		.map((template) => ({ json: simplify ? simplifyTemplate(template) : template, pairedItem: { item: itemIndex } }));
}

async function getTemplateOperation(context: IExecuteFunctions, itemIndex: number): Promise<INodeExecutionData[]> {
	const templateId = (context.getNodeParameter('templateId', itemIndex) as string).trim();
	if (templateId.length === 0) {
		throw new NodeOperationError(context.getNode(), "Choose a template in 'Template Name or ID'.", { itemIndex });
	}
	const version = context.getNodeParameter('version', itemIndex, 0) as number;
	const simplify = context.getNodeParameter('simplify', itemIndex, true) as boolean;
	const response = await rcRequest.call(context, {
		method: 'GET',
		path: `/v1/templates/${encodeURIComponent(templateId)}`,
		qs: version > 0 ? { version } : undefined,
		itemIndex,
	});
	const result = jsonResult(response, itemIndex);
	if (simplify) result.json = simplifyTemplate(result.json);
	return [result];
}

async function getUsageOperation(context: IExecuteFunctions, itemIndex: number): Promise<INodeExecutionData[]> {
	const response = await rcRequest.call(context, { method: 'GET', path: '/v1/usage', itemIndex });
	return [jsonResult(response, itemIndex)];
}

/* ================================================================== */
/* Shared property fragments                                           */
/* ================================================================== */

const SHOW_TEMPLATE_RENDER = { resource: ['render'], operation: ['template', 'batch'] };
const SHOW_SINGLE_RENDERS = { resource: ['render'], operation: ['template', 'html', 'markdown', 'carousel', 'einvoice'] };

/* ================================================================== */
/* Node                                                                */
/* ================================================================== */

export class RenderStamp implements INodeType {
	description: INodeTypeDescription = {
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
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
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
						action: 'Batch render template',
					},
					{
						name: 'Carousel',
						value: 'carousel',
						description: 'Turn 1-10 slides into a LinkedIn PDF or one PNG per slide',
						action: 'Render carousel',
					},
					{
						name: 'EU E-Invoice',
						value: 'einvoice',
						description: 'Generate a Factur-X / ZUGFeRD PDF/A-3B (with optional Swiss QR-bill) or XRechnung 3.0 XML',
						action: 'Render electronic invoice',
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
						action: 'Render template',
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
						action: 'Get template',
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

			/* ---------------------------- EU E-Invoice ---------------------------- */
			{
				displayName: 'Standard',
				name: 'einvoiceStandard',
				type: 'options',
				options: [
					{ name: 'Factur-X (PDF/A-3B)', value: 'factur-x' },
					{ name: 'XRechnung 3.0 (XML)', value: 'xrechnung_xml' },
					{ name: 'ZUGFeRD (PDF/A-3B)', value: 'zugferd' },
				],
				default: 'factur-x',
				displayOptions: { show: { resource: ['render'], operation: ['einvoice'] } },
			},
			{
				displayName: 'Invoice (JSON)',
				name: 'invoiceJson',
				type: 'json',
				required: true,
				default: '{"invoice_number":"INV-2026-001","issue_date":"2026-12-18","currency":"EUR","profile":"EN16931","buyer_reference":"04011000-12345-67","seller":{"name":"Acme GmbH","vat_id":"DE123456789","street":"Friedrichstr. 10","postal_code":"10117","city":"Berlin","country_code":"DE","email":"billing@acme.de","iban":"DE89370400440532013000"},"buyer":{"name":"Client SAS","street":"Rue de Rivoli 1","postal_code":"75001","city":"Paris","country_code":"FR"},"items":[{"description":"Consulting","quantity":1,"unit_price":1000,"vat_rate":19}]}',
				description: 'Structured EU E-Invoice payload (invoice_number, issue_date, seller, buyer, items, swiss_qr_bill)',
				displayOptions: { show: { resource: ['render'], operation: ['einvoice'] } },
			},
			{
				displayName: 'Zero Retention',
				name: 'einvoiceZeroRetention',
				type: 'boolean',
				default: false,
				description: 'Whether to stream the PDF/XML back without storing it in RenderStamp',
				displayOptions: { show: { resource: ['render'], operation: ['einvoice'] } },
			},
			/* ---------------------------- Template ID ---------------------------- */
			{
				displayName: 'Template Name or ID',
				name: 'templateId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getTemplates' },
				required: true,
				default: '',
				description:
					'Template to render. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
				displayOptions: { show: { resource: ['render', 'template'], operation: ['template', 'batch', 'get'] } },
			},

			/* ------------------------------ Data -------------------------------- */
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
				description: 'Values for the template variables, for example {"recipient_name": "Jane Doe"}',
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
								placeholder: 'e.g. client.name',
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
					{ name: 'JPEG', value: 'jpeg' },
					{ name: 'PDF', value: 'pdf' },
					{ name: 'PNG', value: 'png' },
					{ name: 'Template Default', value: '' },
					{ name: 'WebP', value: 'webp' },
				],
				default: '',
				description: 'Output format. PDF templates render to PDF; image templates render to PNG, JPEG or WebP.',
				displayOptions: { show: SHOW_TEMPLATE_RENDER },
			},

			/* ------------------------------ HTML -------------------------------- */
			{
				displayName: 'HTML',
				name: 'html',
				type: 'string',
				typeOptions: { rows: 10 },
				required: true,
				default: '',
				placeholder: 'e.g. <h1>Hello {{name}}</h1>',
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

			/* ---------------------------- Markdown ------------------------------ */
			{
				displayName: 'Markdown',
				name: 'markdown',
				type: 'string',
				typeOptions: { rows: 12 },
				required: true,
				default: '',
				placeholder: 'e.g. # Weekly report',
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

			/* ---------------------------- Carousel ------------------------------ */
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
								displayName: 'Headline',
								name: 'headline',
								type: 'string',
								default: '',
								description: 'Big hook headline (max 200 characters)',
							},
							{
								displayName: 'Image URL',
								name: 'imageUrl',
								type: 'string',
								default: '',
								placeholder: 'e.g. https://example.com/image.png',
							},
							{
								displayName: 'Points',
								name: 'points',
								type: 'string',
								typeOptions: { rows: 4 },
								default: '',
								description: 'Numbered key points, one per line (up to 6)',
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
				placeholder: 'e.g. @yourname',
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

			/* ------------------------------ Batch ------------------------------- */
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

			/* ------------------------------ Output ------------------------------ */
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
				description: 'Name of the binary field for the file. PNG carousels add _1, _2 and so on to the name.',
				displayOptions: { show: { ...SHOW_SINGLE_RENDERS, output: ['binary'] } },
			},

			/* ------------------------------ Options ----------------------------- */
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
						placeholder: 'e.g. invoice-2026-0142.pdf',
						description: 'File name for binary output (letters, digits, dots, dashes and underscores)',
						displayOptions: { show: { '/operation': ['template', 'html', 'markdown'] } },
					},
					{
						displayName: 'Full Page',
						name: 'fullPage',
						type: 'boolean',
						default: false,
						description: 'Whether to capture the full page. Not supported yet: the API returns a warning and captures the viewport.',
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
						placeholder: 'e.g. 12mm',
						description: 'PDF page margin on all sides as a CSS length, such as 12mm, 0.5in or 24px',
					},
					{
						displayName: 'Omit Background',
						name: 'omitBackground',
						type: 'boolean',
						default: false,
						description: 'Whether to omit the background. Not supported yet: the API returns a warning and renders backgrounds.',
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
						placeholder: 'e.g. https://example.com/hooks/renderstamp',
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
						description:
							'Whether to stream the file without storing it or the request data (Growth and Scale plans, binary output only)',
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

			/* --------------------------- Template list -------------------------- */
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
						placeholder: 'e.g. invoices',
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
				description: 'Whether to return a simplified version of the response instead of the raw data',
				displayOptions: { show: { resource: ['template'] } },
			},
		],
	};

	methods = {
		loadOptions: {
			async getTemplates(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const options: INodePropertyOptions[] = [];
				let cursor: string | null = null;
				for (let page = 0; page < MAX_TEMPLATE_PAGES; page++) {
					const response = await rcRequest.call(this, {
						method: 'GET',
						path: '/v1/templates',
						qs: cursor === null ? { limit: TEMPLATE_PAGE_SIZE } : { limit: TEMPLATE_PAGE_SIZE, cursor },
					});
					const parsed = toJson(response.body);
					const body = isPlainObject(parsed) ? parsed : {};
					const builtin = page === 0 && Array.isArray(body.builtin) ? (body.builtin as IDataObject[]) : [];
					const custom = Array.isArray(body.items) ? (body.items as IDataObject[]) : [];
					for (const [list, label] of [
						[custom, 'Custom'],
						[builtin, 'Built-in'],
					] as const) {
						for (const template of list) {
							if (typeof template.id !== 'string') continue;
							const name = typeof template.name === 'string' ? template.name : template.id;
							const kind = template.kind === 'pdf' ? 'PDF' : 'Image';
							const size =
								typeof template.width === 'number' && typeof template.height === 'number' && template.kind !== 'pdf'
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
					if (cursor === null) break;
				}
				return options;
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const resource = this.getNodeParameter('resource', 0) as string;
		const operation = this.getNodeParameter('operation', 0) as string;

		if (resource === 'render' && operation === 'batch') {
			return [await renderBatch(this, items)];
		}

		const returnData: INodeExecutionData[] = [];
		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			try {
				const item = items[itemIndex] as INodeExecutionData;
				let output: INodeExecutionData[];
				if (resource === 'render' && operation === 'template') output = await renderTemplate(this, itemIndex, item);
				else if (resource === 'render' && operation === 'html') output = await renderHtml(this, itemIndex);
				else if (resource === 'render' && operation === 'markdown') output = await renderMarkdown(this, itemIndex);
				else if (resource === 'render' && operation === 'carousel') output = await renderCarousel(this, itemIndex);
				else if (resource === 'render' && operation === 'einvoice') output = await renderEInvoice(this, itemIndex);
				else if (resource === 'template' && operation === 'getMany') output = await listTemplatesOperation(this, itemIndex);
				else if (resource === 'template' && operation === 'get') output = await getTemplateOperation(this, itemIndex);
				else if (resource === 'account' && operation === 'getUsage') output = await getUsageOperation(this, itemIndex);
				else {
					throw new NodeOperationError(this.getNode(), `The operation "${operation}" is not supported for "${resource}".`, {
						itemIndex,
					});
				}
				returnData.push(...output);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: itemIndex } });
					continue;
				}
				throw toNodeError(this, error, itemIndex);
			}
		}
		return [returnData];
	}
}
