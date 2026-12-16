# `renderstamp-cli`

Official CLI for [RenderStamp](https://renderstamp.com) — render PDFs, `@2x` PNG/WebP images, Markdown reports, and LinkedIn carousels from your terminal or coding agent.

## Quick start

```bash
npx renderstamp-cli login --key rc_live_YOUR_KEY
npx renderstamp-cli templates
npx renderstamp-cli render --template invoice-modern --format pdf --data '{"invoice_number":"INV-101"}' --out invoice.pdf
```

## Global install

```bash
npm install -g renderstamp-cli
renderstamp --help
```
