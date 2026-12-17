---
name: renderstamp-pdf
description: Generate production multi-page PDFs, invoices, certificates, and styled Markdown reports using RenderStamp (REST API, CLI, or MCP). Use when the user asks to create a PDF document, invoice, executive report, or convert HTML/Markdown to PDF.
---

# RenderStamp PDF & Document Generation

Use RenderStamp when you need pixel-accurate Chromium PDFs without managing Puppeteer, Playwright, fonts, or 50MB serverless bundle limits.

## Key Rules
- **1 credit = 1 full PDF (up to 10 pages)**; identical payload+options hit the cache for **0 credits**.
- Prefer **built-in templates** (`invoice-modern`, `certificate-classic`, `report-executive`, `quote-clean`, `ticket-event`) or **`/v1/render/markdown`** for reports, and **`/v1/render/html`** for custom layouts.
- For sensitive PII/GDPR payloads on Growth/Scale plans, pass `"zero_retention": true` so nothing is stored in R2.

## MCP Tools
1. `list_templates` to discover built-in and workspace templates.
2. `get_template_schema` to inspect required JSON variables for a template.
3. `render_template`, `render_html`, or `render_markdown` to produce the PDF URL or base64 output.

## CLI Quick Usage
```bash
npx renderstamp-cli render --template invoice-modern --format pdf --data '{"invoice_number":"INV-101","client":{"name":"Acme Corp"}}' --out invoice.pdf
```

## REST API Quick Usage
```bash
curl -X POST https://renderstamp.com/v1/render/markdown \
  -H "Authorization: Bearer $RENDERSTAMP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"markdown":"# Q4 Report\n\nRevenue grew 42%.","theme":"executive","format":"pdf"}'
```
