# n8n-nodes-renderstamp

[![npm version](https://img.shields.io/npm/v/n8n-nodes-renderstamp)](https://www.npmjs.com/package/n8n-nodes-renderstamp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

n8n community node, made by RenderStamp, for [RenderStamp](https://renderstamp.com): render branded multi-page PDFs and `@2x` images from templates, raw HTML, Markdown, and LinkedIn carousels straight from your n8n workflows.

## Installation

### n8n Cloud & Desktop
In n8n, open **Settings > Community Nodes > Install** and enter:

```text
n8n-nodes-renderstamp
```

### Self-Hosted (npm)
```bash
npm install n8n-nodes-renderstamp
```
Restart your n8n instance after installing.

## Credentials

1. Create a free API key at <https://renderstamp.com/app/api-keys> (50 credits a month, no credit card).
2. In n8n, add a **RenderStamp API** credential: paste your `rc_live_...` key and keep the base URL `https://renderstamp.com` (or your own deployment).
3. Click **Test** — calls `GET /v1/usage` and costs **0 credits**.

## Operations

| Resource | Operation | API | Credits |
| --- | --- | --- | --- |
| Render | Template | `POST /v1/render` | 1 per document (up to 10 pages) or `@2x` image, 0 on cache hit |
| Render | HTML | `POST /v1/render/html` | 1 |
| Render | Markdown | `POST /v1/render/markdown` | 1 |
| Render | Carousel | `POST /v1/render/carousel` | 1 for the full PDF, 1 per PNG slide |
| Render | Batch | `POST /v1/render/batch` | 1 per item, chunked to your plan limit |
| Render | EU E-Invoice | `POST /v1/render/einvoice` | 1 (Growth and Scale; 5 sandbox calls a month on Free and Starter) |
| Template | Get Many / Get | `GET /v1/templates` | 0 |
| Account | Get Usage | `GET /v1/usage` | 0 |

Every render operation can return the **CDN URL (JSON)** or the **file as binary data**, ready for Gmail, Slack, Google Drive, Notion, or S3 nodes.
**Zero Retention** (Growth and Scale plans) streams the file back without storing it or the request payload.

## Ready-to-Import Example Workflows

Import-ready workflows live in [`workflows/`](https://github.com/ketannsaint/renderstamp/tree/main/workflows):

- `n8n-stripe-to-invoice-pdf.json` — Stripe `invoice.paid` to branded invoice PDF by email
- `n8n-ai-markdown-report-pdf.json` — AI-written weekly report rendered as an executive PDF
- `n8n-course-certificate-email.json` — LMS webhook to course certificate by email
- `n8n-sheets-bulk-social-images.json` — Google Sheets rows to Open Graph images, URLs written back
- `n8n-sheets-bulk-certificates.json` — Google Sheets graduates to bulk certificate PDFs emailed automatically
- `n8n-shopify-order-promo-ads.json` — Shopify new product/order to branded promo ad PNGs in Slack/Drive
- `n8n-typeform-receipt-pdf.json` — Typeform submission to branded payment/booking receipt PDF
- `n8n-tally-proposal-pdf.json` — Tally intake form to custom client proposal PDF
- `n8n-rss-to-linkedin-carousel.json` — RSS blog feed to multi-slide LinkedIn PDF carousel
- `n8n-hubspot-deal-quote-pdf.json` — HubSpot closed-won/proposal stage to branded quote PDF
- `n8n-airtable-weekly-kpi-report.json` — Scheduled weekly Airtable KPI rollup to executive PDF in Slack
- `n8n-calendly-booking-ticket-pdf.json` — Calendly event booking to branded event ticket/pass PDF
- `n8n-github-release-changelog-card.json` — GitHub release webhook to `@2x` social changelog card
- `n8n-webhook-html-to-pdf-s3.json` — Generic webhook HTML payload to Zero-Retention PDF archived in S3

## Development

```bash
pnpm --filter n8n-nodes-renderstamp build
pnpm --filter n8n-nodes-renderstamp typecheck
```

## License

MIT
