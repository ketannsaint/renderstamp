# `renderstamp` (Python SDK)

Official zero-dependency Python SDK for [RenderStamp](https://renderstamp.com). Works on Python 3.9+ using only the standard library (`urllib`, `hmac`, `hashlib`, `json`).

[![PyPI version](https://img.shields.io/pypi/v/renderstamp)](https://pypi.org/project/renderstamp/)
[![Python versions](https://img.shields.io/pypi/pyversions/renderstamp)](https://pypi.org/project/renderstamp/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

- **Multi-page PDFs, PNG, JPEG, WebP** from reusable templates, raw HTML/CSS, Markdown, or live URLs
- **1 credit = 1 full PDF (up to 10 pages)** or 1 `@2x` image — **0 credits on cache hits**
- **LinkedIn PDF Carousels**, **Batch rendering**, **Zero-Retention streaming**, **Signed Instant URLs**, and **Webhook verification**
- **Zero third-party dependencies** — drop into AWS Lambda, FastAPI, Django, or scripts without bloat

## Install

```bash
pip install renderstamp
```

## Quick start

```python
import os
from renderstamp import RenderStamp

rs = RenderStamp(api_key=os.environ["RENDERSTAMP_API_KEY"])

result = rs.render(
    template_id="invoice-modern",
    format="pdf",
    data={
        "invoice_number": "INV-2048",
        "client": {"name": "Acme Corp"},
        "items": [{"description": "Annual License", "quantity": 1, "unit_price": 1200}],
    },
    options={"page_format": "A4", "wait_until": "networkidle0"},
)

print(result["url"])
```

## HTML, Markdown, and Carousels

```python
# Raw HTML to Zero-Retention PDF
pdf = rs.render_html(
    html="<h1>Statement for {{name}}</h1>",
    data={"name": "Acme Corp"},
    format="pdf",
    zero_retention=True,
)

# Markdown to Executive PDF
report = rs.render_markdown(
    markdown="# Weekly Ops Summary\n\nAll systems nominal.",
    theme="executive",
    format="pdf",
)

# LinkedIn Carousel PDF (1 credit total)
carousel = rs.render_carousel(
    author_name="Alex Rivera",
    author_handle="@alexrivera",
    format="pdf",
    slides=[
        {"badge": "01", "headline": "Serverless PDFs without Chromium OOM"},
        {"badge": "02", "headline": "Zero dependencies on Python 3.9+"},
    ],
)
```

## Signed Instant URLs & Webhooks

```python
from renderstamp import sign_instant_url, verify_webhook_signature

url = sign_instant_url(
    "og-blog-dark",
    {"title": "Shipping PDFs at the Edge", "tag": "Engineering"},
    workspace_id=os.environ["RENDERSTAMP_WORKSPACE_ID"],
    signing_secret=os.environ["RENDERSTAMP_SIGNING_SECRET"],
)

valid = verify_webhook_signature(
    raw_body,
    request.headers.get("X-RenderStamp-Signature"),
    os.environ["RENDERSTAMP_WEBHOOK_SECRET"],
)
```

## Error Handling

```python
from renderstamp import RenderStamp, RenderStampError

try:
    rs.render(template_id="invoice-modern", format="pdf", data={})
except RenderStampError as err:
    print(err.status, err.code, err.message, err.request_id)
```

## Documentation & Links

- [API Documentation](https://renderstamp.com/docs) ([Markdown mirror](https://renderstamp.com/docs.md))
- [MCP Server for Claude, Cursor & Codex](https://renderstamp.com/mcp)
- [Free API Key (100 credits/mo)](https://renderstamp.com/app/signup)
