---
name: renderstamp-compliance
description: Generate, parse, and check EU e-invoices (Factur-X 1.10, ZUGFeRD 2.6, XRechnung 3.0.2, Peppol BIS Billing 3.0, Swiss QR-bill v2.3) via RenderStamp MCP or REST API.
---

# RenderStamp Compliance Skill

Use this skill when generating, checking, or parsing structured invoices. E-invoices are generated and checked in-house. That is not a full conformance validation, so tell the user to validate with their own tax or portal validator before relying on a document.

## MCP Tools
- `render_einvoice`: Generate Factur-X / ZUGFeRD PDF invoices or XRechnung XML.
- `validate_einvoice`: Run in-house checks on a PDF or CII XML invoice (embedded XML, totals and key fields).
- `merge_pdfs`: Join an invoice with its attachments.

## REST API
- `POST /v1/render/einvoice` with `"standard": "peppol-bis-3.0"` returns Peppol BIS Billing 3.0 UBL XML.
- `POST /v1/einvoice/parse` reads an inbound invoice into JSON.
- `POST /v1/pdf/fill` fills an existing AcroForm PDF.