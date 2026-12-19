---
name: renderstamp-compliance
description: Generate, parse, and validate certified EU/US compliant documents (Factur-X 1.10, ZUGFeRD 2.6, XRechnung 3.0.2, Peppol BIS Billing 3.0, Swiss QR-bill v2.3, PDF/A-3B, PDF/UA-1) via RenderStamp MCP or REST API.
---

# RenderStamp Compliance Skill

Use this skill when generating, validating, or parsing legally regulated invoices or accessible documents.

## MCP Tools
- `render_einvoice`: Generate Factur-X / ZUGFeRD / XRechnung invoices.
- `render_peppol_ubl`: Generate OASIS UBL 2.1 Invoice (`380`) or CreditNote (`381`) XML for Peppol BIS Billing 3.0 or XRechnung 3.0.2.
- `validate_einvoice`: Validate any PDF/A-3B or CII/UBL XML invoice (uses veraPDF + Mustangproject 2.27.0 when available).
- `parse_einvoice`: Extract and normalize inbound Factur-X, ZUGFeRD, XRechnung, or Peppol UBL invoices to JSON.
- `render_accessible_pdf`: Render semantically tagged PDF/UA documents for EU EAA and US ADA Title II.
- `fill_pdf_form`: Populate existing AcroForm PDFs or apply coordinate overlays and flatten.
