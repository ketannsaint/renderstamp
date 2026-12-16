# RenderStamp Agent Skills (`skills.sh`)

Official agent skills for generating production PDFs, invoices, Markdown reports, LinkedIn PDF carousels, and Open Graph images with [RenderStamp](https://renderstamp.com).

## Install

```bash
npx skills add renderstamp/agent-skills
```

Or install a single skill:

```bash
npx skills add renderstamp/agent-skills --skill renderstamp-pdf
```

## Included Skills

| Skill | Use Case |
| --- | --- |
| `renderstamp-pdf` | Generate multi-page PDFs, invoices, and Markdown reports (1 credit for up to 10 pages) |
| `renderstamp-carousel` | Turn slide outlines or blog posts into LinkedIn PDF carousels and PNG decks |
| `renderstamp-og-images` | Generate Open Graph cards, social visuals, and Signed Instant URLs |
| `renderstamp-templates` | List templates, inspect variable schemas, and apply Brand Kits |

## Authentication

- **Remote MCP (OAuth 2.1 or API key):** Connect `https://renderstamp.com/mcp` in Claude, Claude Code, Cursor, Codex, or ChatGPT.
- **CLI:** `npx renderstamp-cli login` or set `RENDERSTAMP_API_KEY=rc_live_...`.
- **REST API:** `Authorization: Bearer rc_live_...` against `https://renderstamp.com/v1/*`.
