---
name: renderstamp-templates
description: List, inspect, and manage RenderStamp HTML/CSS templates and Brand Kits. Use when discovering available templates, checking template variable schemas, or applying workspace branding.
---

# RenderStamp Templates & Brand Kits

## Workflow
1. **Discover templates:** Call `list_templates` (MCP) or `npx renderstamp-cli templates` or `GET /v1/templates`.
2. **Inspect variables:** Call `get_template_schema` (MCP) or `GET /v1/templates/:id` to see exact variable names and sample data.
3. **Apply Brand Kits:** Pass `brand_kit_id` (or omit to use the workspace default Brand Kit) so logos, primary colors, Google Fonts, and footers apply automatically.

## CLI Commands
```bash
npx renderstamp-cli templates
npx renderstamp-cli templates --kind pdf
```
