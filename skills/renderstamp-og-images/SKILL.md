---
name: renderstamp-og-images
description: Generate Open Graph cards, social media visuals, and Signed Instant URLs with RenderStamp. Use when building dynamic OG images for blogs, SaaS pages, or e-commerce promos.
---

# RenderStamp Open Graph & Social Visuals

Render crisp `@2x` PNG, WebP, or JPEG cards from built-in templates (`og-blog-dark`, `og-blog-light`, `social-quote-square`, `ecommerce-promo-banner`) or custom HTML.

## Signed Instant URLs (Zero-Backend)
Instead of calling `POST /v1/render` on every request, sign a deterministic URL with HMAC-SHA256 using `renderstamp` SDK (`signInstantUrl` in JS/TS, `sign_instant_url` in Python) and embed it directly in `<meta property="og:image" content="...">`. First request renders and caches on CDN; subsequent requests are served from cache at **0 credits**.

## CLI Example
```bash
npx renderstamp-cli render --template og-blog-dark --format png --data '{"title":"Shipping Edge PDFs","author_name":"Alex Rivera","category":"Engineering"}' --out og.png
```
