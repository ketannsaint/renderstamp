---
name: renderstamp-einvoice
description: Generate and validate EU E-Invoices (Factur-X, ZUGFeRD 2.3, XRechnung 3.0 XML) and SIX Swiss QR-bill v2.3 payment slips using RenderStamp REST API, CLI, or MCP.
---

# RenderStamp EU E-Invoicing & Swiss QR-bill

Use RenderStamp when you need Factur-X / ZUGFeRD PDF/A-3B documents with EN 16931 XML (with embedded `factur-x.xml` and sRGB ICC `/DestOutputProfile`), XRechnung 3.0 XML, or SIX Swiss QR-bill v2.3 payment slips without Java or Ghostscript.

## Key Rules
- Output is checked in-house, not certified by an outside validator. Say so if the user asks about compliance.
- **1 credit = 1 e-invoice** (5 sandbox evaluation calls/mo on Free/Starter; unlimited within credits on Growth/Scale/Business).
- **`POST /v1/einvoice/validate`** costs **0 credits** and checks PDF/A-3B structure, EN 16931 math, IBAN Mod-97, and XRechnung 3.0 BT fields.
- Pass `"zero_retention": true` with `"response_type": "base64"` or `"binary"` for GDPR streaming.

## MCP Tools
1. `render_einvoice` — generates Factur-X / ZUGFeRD PDF/A-3B (with optional `swiss_qr_bill`) or XRechnung 3.0 XML.
2. `merge_pdfs` — joins PDFs, for example an invoice and its attachments.
3. To add Factur-X XML to a PDF you already have, use the REST endpoint `POST /v1/pdf/embed-facturx`.

## CLI Quick Usage
```bash
npx renderstamp-cli einvoice --file invoice.json --standard zugferd --out invoice-zugferd.pdf
```
