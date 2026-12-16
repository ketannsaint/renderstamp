# `@rendercraft/embed`

Zero-dependency JavaScript/TypeScript SDK for embedding the **RenderStamp Studio & Visual Template Editor** inside your own SaaS or agency portal via an authenticated iframe.

## Install

```bash
npm install @rendercraft/embed
```

## Quick start

```ts
import { createRenderStampEmbed } from "@rendercraft/embed";

const editor = createRenderStampEmbed({
  container: "#template-editor",
  token: workspaceEmbedToken,
  templateId: "invoice-modern",
  onSave: ({ templateId, version }) => {
    console.log("Saved template", templateId, "v" + version);
  }
});
```

## Documentation

- [RenderStamp Docs](https://renderstamp.com/docs)
- [Studio & Embed Overview](https://renderstamp.com/pricing)
