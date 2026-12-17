# `renderstamp`

Official zero-dependency TypeScript & JavaScript SDK for [RenderStamp](https://renderstamp.com). Works in Node.js 18+, Cloudflare Workers, Deno, Bun, and modern browsers.

[![npm version](https://img.shields.io/npm/v/renderstamp)](https://www.npmjs.com/package/renderstamp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

- **Multi-page PDFs, PNG, JPEG, WebP** from reusable templates, raw HTML/CSS, Markdown, or live URLs
- **1 credit = 1 full PDF (up to 10 pages)** or 1 `@2x` image — **0 credits on cache hits**
- **LinkedIn PDF Carousels**, **Batch rendering**, **Zero-Retention streaming**, **Signed Instant URLs**, and **Webhook verification**
- **Zero runtime dependencies** — uses native `fetch` and Web Crypto (`crypto.subtle`)

## Install

```bash
npm install renderstamp
```

Need a terminal workflow or AI-agent CLI? Use [`renderstamp-cli`](https://www.npmjs.com/package/renderstamp-cli): `npx renderstamp-cli --help`.

## Quick start

```ts
import { RenderStamp } from "renderstamp";

const rs = new RenderStamp({
  apiKey: process.env.RENDERSTAMP_API_KEY!
});

const result = await rs.render({
  template_id: "invoice-modern",
  format: "pdf",
  data: {
    invoice_number: "INV-2048",
    client: { name: "Acme Corp" },
    items: [{ description: "Annual License", quantity: 1, unit_price: 1200 }]
  },
  options: { page_format: "A4", wait_until: "networkidle0" }
});

console.log(result.url);
```

## Render HTML, Markdown, Carousels, and URLs

```ts
// 1. Raw HTML/CSS to PDF
const pdf = await rs.renderHtml({
  html: "<h1>Hello {{name}}</h1>",
  data: { name: "World" },
  format: "pdf",
  zero_retention: true
});

// 2. Markdown to styled executive PDF
const report = await rs.renderMarkdown({
  markdown: "# Q4 Board Update\n\n- ARR grew **42% QoQ**",
  theme: "executive",
  format: "pdf"
});

// 3. LinkedIn PDF Carousel (1 credit total)
const carousel = await rs.renderCarousel({
  author_name: "Alex Rivera",
  author_handle: "@alexrivera",
  format: "pdf",
  slides: [
    { badge: "01", headline: "Why Puppeteer breaks on serverless", body: "50MB limits & cold starts." },
    { badge: "02", headline: "Render PDFs at the edge", points: ["Zero binaries", "0-credit cache"] }
  ]
});
```

## Signed Instant URLs & Webhooks

```ts
import { signInstantUrl, verifyWebhookSignature } from "renderstamp";

const ogUrl = await signInstantUrl(
  "og-blog-dark",
  { title: "Shipping PDFs at the Edge", tag: "Engineering" },
  {
    workspaceId: process.env.RENDERSTAMP_WORKSPACE_ID!,
    signingSecret: process.env.RENDERSTAMP_SIGNING_SECRET!
  }
);

const isValid = await verifyWebhookSignature(
  rawBody,
  request.headers.get("x-renderstamp-signature"),
  process.env.RENDERSTAMP_WEBHOOK_SECRET!
);
```

## Error Handling

```ts
import { RenderStamp, RenderStampError } from "renderstamp";

try {
  await rs.render({ template_id: "invoice-modern", format: "pdf", data: {} });
} catch (err) {
  if (err instanceof RenderStampError) {
    console.error(err.status, err.code, err.message, err.requestId);
  }
}
```

## Documentation & Links

- [API Documentation](https://renderstamp.com/docs) ([Markdown mirror](https://renderstamp.com/docs.md))
- [MCP Server for Claude, Cursor & Codex](https://renderstamp.com/mcp)
- [Free API Key (100 credits/mo)](https://renderstamp.com/app/signup)
