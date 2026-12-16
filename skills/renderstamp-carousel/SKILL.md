---
name: renderstamp-carousel
description: Create branded LinkedIn PDF carousels and PNG slide decks from structured slide outlines using RenderStamp. Use when the user wants to turn an article, thread, or summary into a LinkedIn carousel PDF.
---

# RenderStamp LinkedIn Carousel Generator

Generate multi-slide LinkedIn PDF carousels (or individual PNG slides) with automatic Brand Kit typography, colors, and author handles.

## Cost Advantage
- `format: "pdf"` costs **1 credit total** for the entire multi-slide PDF deck (up to 10 slides).
- `format: "png"` costs 1 credit per slide.

## Slide Schema
Each slide in `slides[]` supports:
- `badge` (optional short category tag, e.g. `"01 / BENCHMARK"`)
- `headline` (required, punchy 4-10 words)
- `body` (optional short paragraph)
- `points` (optional array of 2-4 bullet strings)
- `image_url` (optional HTTPS image URL)

## MCP Tool
Call `render_carousel` with `slides`, `author_name`, `author_handle`, and `format: "pdf"`.

## REST API Example
```bash
curl -X POST https://renderstamp.com/v1/render/carousel \
  -H "Authorization: Bearer $RENDERSTAMP_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "author_name": "Alex Rivera",
    "author_handle": "@alexrivera",
    "format": "pdf",
    "slides": [
      {"badge": "01", "headline": "Why Puppeteer breaks on serverless", "body": "50MB bundle limits and cold starts kill PDF reliability."},
      {"badge": "02", "headline": "Move rendering to the edge", "points": ["Zero binary deploys", "1 credit per 10-page PDF", "0-credit cache hits"]}
    ]
  }'
```
