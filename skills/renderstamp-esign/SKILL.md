---
name: renderstamp-esign
description: Seal documents with tamper-evident SHA-256 attestations (/v/:token), pause AI agent workflows for human approval (/approve/:token), and send multi-party ESIGN/UETA/eIDAS SES signature envelopes (/sign/:token).
---

# RenderStamp Trust & E-Sign Skill

Use this skill when an AI agent or workflow requires legal witness sealing, human-in-the-loop sign-off, or multi-party e-signatures.

## MCP Tools
- `request_document_approval`: Pause execution in `pending` state and return a `/approve/:token` review URL for a human approver.
- `create_signature_envelope`: Create a multi-party signing envelope from a PDF and return `/sign/:token` signing links.
- `seal_and_attest_document`: Hash and attest a PDF with a public `/v/:token` verification certificate URL.
- `verify_attestation`: Check validity, revocation status, and SHA-256 hash of any `/v/:token` attestation.
- `run_template_regression_tests`: Run golden-data regression CI assertions before promoting templates to production.
