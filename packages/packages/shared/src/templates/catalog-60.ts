/**
 * 36 additional production-grade built-in templates (bringing the built-in
 * catalog from 24 to 60 templates across SaaS, Social, E-commerce, Real Estate,
 * Business PDFs, and Events/Credentials).
 */
import type { BuiltinTemplateSpec } from "./index.js";

export const CATALOG_60_TEMPLATE_SPECS: readonly BuiltinTemplateSpec[] = [
  /* ------------------------------------------------------------------ */
  /* SaaS & Developer Tools (6)                                         */
  /* ------------------------------------------------------------------ */
  {
    slug: "saas-changelog-dark",
    name: "SaaS Changelog Card (Dark)",
    description: "Release announcement card for product changelogs, X, and LinkedIn.",
    category: "saas",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 630,
    page_format: "a4",
    landscape: false,
    html: `<article class="card">
  <header class="top">
    <div class="brand">
      {{#if brand.has_logo}}<img class="logo" src="{{brand.logo_url}}" alt="{{brand.name}}" />{{/if}}
      <span>{{default product_name brand.name}}</span>
    </div>
    <span class="ver">{{version}}</span>
  </header>
  <main class="main">
    <span class="pill">{{category_tag}}</span>
    <h1>{{title}}</h1>
    <p>{{summary}}</p>
  </main>
  <footer class="foot">
    <span>{{date release_date "medium"}}</span>
    <span class="cta">{{cta_label}} →</span>
  </footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #0f172a; color: #f8fafc; }
.card { width: 100%; height: 100%; padding: 56px 64px; display: flex; flex-direction: column; justify-content: space-between; background: radial-gradient(circle at 85% 15%, {{brand.accent_color}}44, transparent 48%), linear-gradient(135deg, #09090b 0%, #111827 100%); }
.top { display: flex; align-items: center; justify-content: space-between; }
.brand { display: flex; align-items: center; gap: 14px; font-size: 22px; font-weight: 700; }
.logo { height: 34px; max-width: 140px; object-fit: contain; }
.ver { font-family: monospace; font-size: 18px; font-weight: 700; padding: 8px 16px; border-radius: 999px; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.16); }
.main { display: flex; flex-direction: column; gap: 18px; max-width: 920px; }
.pill { align-self: flex-start; font-size: 15px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #fff; background: {{brand.accent_color}}; padding: 6px 14px; border-radius: 999px; }
h1 { font-size: 54px; line-height: 1.08; font-weight: 800; letter-spacing: -0.03em; }
p { font-size: 24px; line-height: 1.45; color: #cbd5e1; }
.foot { display: flex; align-items: center; justify-content: space-between; border-top: 1px solid rgba(255,255,255,0.14); padding-top: 22px; font-size: 18px; color: #94a3b8; }
.cta { font-weight: 700; color: #fff; }`,
    sample_data: {
      product_name: "Acme Cloud",
      version: "v2.8.0",
      category_tag: "New Feature",
      title: "Visual Canvas & Instant Webhooks",
      summary: "Design dynamic templates visually and stream signed render events to your stack in under 150ms.",
      release_date: "2026-12-16",
      cta_label: "Read changelog"
    }
  },
  {
    slug: "saas-metrics-digest",
    name: "SaaS Weekly Metrics Digest",
    description: "KPI summary card with MRR, active users, and an inline SVG sparkline.",
    category: "saas",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 675,
    page_format: "a4",
    landscape: false,
    html: `<article class="wrap">
  <header class="head">
    <div>
      <p class="eyebrow">{{period_label}}</p>
      <h1>{{default company_name brand.name}} Growth Snapshot</h1>
    </div>
    <span class="delta">{{growth_badge}}</span>
  </header>
  <section class="kpis">
    <div class="kpi"><span class="lbl">MRR</span><strong>{{currency mrr "USD"}}</strong></div>
    <div class="kpi"><span class="lbl">Active Teams</span><strong>{{number active_teams}}</strong></div>
    <div class="kpi"><span class="lbl">API Renders</span><strong>{{number total_renders}}</strong></div>
  </section>
  <section class="chart-box">
    <p class="lbl">Weekly Trend</p>
    <div class="chart">{{chart trend type="line" color=brand.primary_color}}</div>
  </section>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #f8fafc; color: #0f172a; }
.wrap { width: 100%; height: 100%; padding: 48px 56px; display: flex; flex-direction: column; justify-content: space-between; gap: 24px; }
.head { display: flex; align-items: flex-start; justify-content: space-between; }
.eyebrow { font-size: 15px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: {{brand.primary_color}}; margin-bottom: 6px; }
h1 { font-size: 38px; font-weight: 800; letter-spacing: -0.02em; }
.delta { font-size: 18px; font-weight: 700; color: #059669; background: #d1fae5; padding: 8px 16px; border-radius: 999px; }
.kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
.kpi { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 22px 24px; display: flex; flex-direction: column; gap: 8px; }
.lbl { font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; }
.kpi strong { font-size: 36px; font-weight: 800; letter-spacing: -0.02em; }
.chart-box { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px 24px; display: flex; flex-direction: column; gap: 10px; }
.chart svg { width: 100%; height: 210px; }`,
    sample_data: {
      period_label: "Week 50 · Dec 2026",
      company_name: "RenderStamp",
      growth_badge: "+18.4% WoW",
      mrr: 42800,
      active_teams: 614,
      total_renders: 1284000,
      trend: [
        { label: "Mon", value: 142000 },
        { label: "Tue", value: 168000 },
        { label: "Wed", value: 189000 },
        { label: "Thu", value: 215000 },
        { label: "Fri", value: 248000 },
        { label: "Sat", value: 156000 },
        { label: "Sun", value: 166000 }
      ]
    }
  },
  {
    slug: "saas-release-notes-pdf",
    name: "SaaS Release Notes (PDF)",
    description: "Structured A4 release notes and customer update sheet with markdown body.",
    category: "saas",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: `<article class="doc">
  <header class="head">
    <div>
      <p class="kicker">Release Notes · {{version}}</p>
      <h1>{{title}}</h1>
    </div>
    <span class="dt">{{date published_at "long"}}</span>
  </header>
  <section class="intro">{{markdown summary_md}}</section>
  <section class="items">
    <h2>Highlights</h2>
    {{#each highlights}}
    <div class="item">
      <span class="tag">{{tag}}</span>
      <div><strong>{{heading}}</strong><p>{{detail}}</p></div>
    </div>
    {{/each}}
  </section>
  <footer class="foot">{{default brand.footer_text "Published by RenderStamp"}}</footer>
</article>`,
    css: `@page { size: A4; margin: 18mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #0f172a; font-size: 13px; line-height: 1.55; }
.doc { display: flex; flex-direction: column; gap: 22px; }
.head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid {{brand.primary_color}}; padding-bottom: 14px; }
.kicker { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: {{brand.primary_color}}; margin-bottom: 4px; }
h1 { font-size: 26px; font-weight: 800; }
.dt { font-size: 12px; color: #64748b; }
.intro p { margin-bottom: 8px; color: #334155; }
.items h2 { font-size: 15px; font-weight: 700; margin-bottom: 12px; }
.item { display: flex; gap: 12px; padding: 12px; border: 1px solid #e2e8f0; border-radius: 10px; margin-bottom: 10px; }
.tag { align-self: flex-start; font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 3px 8px; border-radius: 999px; background: #eff6ff; color: {{brand.primary_color}}; }
.item p { color: #475569; margin-top: 2px; }
.foot { margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 11px; color: #64748b; }`,
    sample_data: {
      version: "2026.12",
      title: "December Platform Release",
      published_at: "2026-12-16",
      summary_md: "This release introduces **Visual Studio**, **Figma frame imports**, and **Compiler 2.0** math and markdown helpers.",
      highlights: [
        { tag: "New", heading: "Visual Canvas Editor", detail: "Drag, resize, and bind template variables without writing CSS." },
        { tag: "API", heading: "PDF Toolkit Endpoints", detail: "Merge, split, and watermark multi-page PDFs in one API call." }
      ]
    }
  },
  {
    slug: "github-repo-card",
    name: "GitHub Open Source Card",
    description: "Social Open Graph card for open-source repositories with stars and language pill.",
    category: "saas",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 630,
    page_format: "a4",
    landscape: false,
    html: `<article class="repo">
  <div class="top">
    <span class="owner">{{owner}} /</span>
    <span class="lang">{{language}}</span>
  </div>
  <h1>{{repo_name}}</h1>
  <p class="desc">{{description}}</p>
  <footer class="stats">
    <div class="stat"><strong>{{number stars}}</strong><span>Stars</span></div>
    <div class="stat"><strong>{{number forks}}</strong><span>Forks</span></div>
    <div class="stat"><strong>{{license}}</strong><span>License</span></div>
  </footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #ffffff; color: #111827; }
.repo { width: 100%; height: 100%; padding: 60px 68px; display: flex; flex-direction: column; justify-content: space-between; border-top: 10px solid {{brand.primary_color}}; }
.top { display: flex; align-items: center; justify-content: space-between; }
.owner { font-size: 26px; font-weight: 600; color: #6b7280; }
.lang { font-size: 16px; font-weight: 700; padding: 8px 16px; border-radius: 999px; background: #f3f4f6; color: #111827; }
h1 { font-size: 68px; font-weight: 800; letter-spacing: -0.03em; }
.desc { font-size: 26px; line-height: 1.45; color: #4b5563; max-width: 960px; }
.stats { display: flex; gap: 56px; border-top: 1px solid #e5e7eb; padding-top: 24px; }
.stat { display: flex; flex-direction: column; gap: 2px; }
.stat strong { font-size: 30px; font-weight: 800; }
.stat span { font-size: 15px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; }`,
    sample_data: {
      owner: "renderstamp",
      repo_name: "renderstamp-sdk",
      language: "TypeScript",
      description: "Zero-dependency TypeScript client for RenderStamp image, PDF, carousel, and signed URL automation.",
      stars: 2480,
      forks: 194,
      license: "MIT"
    }
  },
  {
    slug: "api-status-incident",
    name: "Status & Uptime Card",
    description: "Clean operational status badge card for engineering updates and SLAs.",
    category: "saas",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 630,
    page_format: "a4",
    landscape: false,
    html: `<article class="st">
  <header class="top">
    <span class="badge">{{status_label}}</span>
    <span class="dt">{{date updated_at "medium"}}</span>
  </header>
  <h1>{{headline}}</h1>
  <p>{{message}}</p>
  <footer class="foot">
    <span>30-Day Uptime: <strong>{{uptime_pct}}%</strong></span>
    <span>Median Latency: <strong>{{latency_ms}} ms</strong></span>
  </footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #09090b; color: #fafafa; }
.st { width: 100%; height: 100%; padding: 60px 68px; display: flex; flex-direction: column; justify-content: space-between; }
.top { display: flex; align-items: center; justify-content: space-between; }
.badge { font-size: 16px; font-weight: 700; padding: 8px 18px; border-radius: 999px; background: #059669; color: #fff; }
.dt { font-size: 18px; color: #a1a1aa; }
h1 { font-size: 56px; font-weight: 800; letter-spacing: -0.025em; }
p { font-size: 24px; line-height: 1.45; color: #d4d4d8; max-width: 940px; }
.foot { display: flex; gap: 48px; border-top: 1px solid #27272a; padding-top: 24px; font-size: 20px; color: #a1a1aa; }
.foot strong { color: #fff; }`,
    sample_data: {
      status_label: "All Systems Operational",
      updated_at: "2026-12-16",
      headline: "Global Edge Render Network",
      message: "All regional Chromium workers, R2 asset CDN nodes, and webhook dispatchers are running normally.",
      uptime_pct: "99.98",
      latency_ms: "142"
    }
  },
  {
    slug: "product-hunt-launch",
    name: "Product Launch Banner",
    description: "High-contrast launch announcement graphic for Product Hunt and social feeds.",
    category: "saas",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 630,
    page_format: "a4",
    landscape: false,
    html: `<article class="ph">
  <span class="kicker">{{kicker}}</span>
  <h1>{{title}}</h1>
  <p>{{tagline}}</p>
  <div class="cta">{{cta_text}}</div>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: {{brand.primary_color}}; color: #fff; }
.ph { width: 100%; height: 100%; padding: 64px 72px; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 22px; background: linear-gradient(135deg, {{brand.primary_color}} 0%, #1e1b4b 100%); }
.kicker { font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; background: rgba(255,255,255,0.16); padding: 8px 16px; border-radius: 999px; }
h1 { font-size: 66px; font-weight: 800; line-height: 1.06; letter-spacing: -0.03em; max-width: 960px; }
p { font-size: 26px; color: rgba(255,255,255,0.88); max-width: 820px; line-height: 1.4; }
.cta { margin-top: 8px; font-size: 20px; font-weight: 700; background: #fff; color: #0f172a; padding: 14px 28px; border-radius: 12px; }`,
    sample_data: {
      kicker: "Live Today on Product Hunt",
      title: "RenderStamp 2.0 is Here",
      tagline: "Turn Figma frames, HTML, and AI prompts into branded images, PDFs, and carousels via one API.",
      cta_text: "Try it free today →"
    }
  },

  /* ------------------------------------------------------------------ */
  /* Social & Growth (8)                                                */
  /* ------------------------------------------------------------------ */
  {
    slug: "instagram-quote-minimal",
    name: "Instagram Minimal Quote",
    description: "Clean 1080x1080 founder quote card with author avatar initials and handle.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: `<article class="q">
  <span class="mark">&ldquo;</span>
  <blockquote>{{quote}}</blockquote>
  <footer class="auth">
    <span class="av">{{initials author}}</span>
    <div><strong>{{author}}</strong><span>{{role}}</span></div>
  </footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #fafaf9; color: #111827; }
.q { width: 100%; height: 100%; padding: 96px; display: flex; flex-direction: column; justify-content: space-between; border: 18px solid {{brand.primary_color}}; }
.mark { font-size: 140px; line-height: 0.6; color: {{brand.primary_color}}; font-weight: 800; }
blockquote { font-size: 52px; line-height: 1.24; font-weight: 700; letter-spacing: -0.025em; }
.auth { display: flex; align-items: center; gap: 20px; }
.av { width: 64px; height: 64px; border-radius: 999px; background: {{brand.primary_color}}; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 800; }
.auth strong { display: block; font-size: 24px; }
.auth span { font-size: 20px; color: #6b7280; }`,
    sample_data: {
      quote: "Automate every repetitive visual in your pipeline so your team only designs what moves the needle.",
      author: "Elena Rostova",
      role: "VP of Growth · Northstar"
    }
  },
  {
    slug: "instagram-carousel-cover",
    name: "Instagram Carousel Cover",
    description: "Bold 1080x1350 portrait cover slide engineered for high swipe-through rate.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1350,
    page_format: "a4",
    landscape: false,
    html: `<article class="cov">
  <span class="eyebrow">{{eyebrow}}</span>
  <h1>{{headline}}</h1>
  <p>{{subheadline}}</p>
  <footer class="foot"><span>{{handle}}</span><span class="swipe">Swipe →</span></footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #0f172a; color: #fff; }
.cov { width: 100%; height: 100%; padding: 88px; display: flex; flex-direction: column; justify-content: space-between; background: linear-gradient(160deg, #0f172a 0%, {{brand.primary_color}} 100%); }
.eyebrow { align-self: flex-start; font-size: 22px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; background: rgba(255,255,255,0.14); padding: 10px 20px; border-radius: 999px; }
h1 { font-size: 86px; line-height: 1.05; font-weight: 800; letter-spacing: -0.03em; }
p { font-size: 34px; line-height: 1.4; color: rgba(255,255,255,0.86); }
.foot { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255,255,255,0.22); padding-top: 28px; font-size: 24px; }
.swipe { font-weight: 700; background: #fff; color: #0f172a; padding: 12px 26px; border-radius: 999px; }`,
    sample_data: {
      eyebrow: "Playbook · 7 Steps",
      headline: "How Top SaaS Teams Scale Content",
      subheadline: "Steal the exact template-to-API architecture used by 600+ growth teams.",
      handle: "@renderstamp"
    }
  },
  {
    slug: "linkedin-thought-leader",
    name: "LinkedIn Insight Card",
    description: "Editorial 1200x628 LinkedIn share card with takeaway and author attribution.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 628,
    page_format: "a4",
    landscape: false,
    html: `<article class="li">
  <span class="tag">{{topic}}</span>
  <h1>{{headline}}</h1>
  <footer class="foot">
    <span>{{author_name}} · {{author_title}}</span>
    <span>{{default brand.name "RenderStamp"}}</span>
  </footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #ffffff; color: #0f172a; }
.li { width: 100%; height: 100%; padding: 64px 72px; display: flex; flex-direction: column; justify-content: space-between; border-left: 16px solid {{brand.primary_color}}; }
.tag { align-self: flex-start; font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: {{brand.primary_color}}; }
h1 { font-size: 56px; line-height: 1.12; font-weight: 800; letter-spacing: -0.025em; }
.foot { display: flex; justify-content: space-between; font-size: 20px; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 22px; }`,
    sample_data: {
      topic: "Growth Engineering",
      headline: "Personalized social cards convert 3.2× better than generic stock links.",
      author_name: "Marcus Chen",
      author_title: "Head of Product"
    }
  },
  {
    slug: "youtube-thumbnail-bold",
    name: "YouTube High-CTR Thumbnail",
    description: "1280x720 high-contrast video thumbnail with bold headline and episode badge.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1280,
    height: 720,
    page_format: "a4",
    landscape: false,
    html: `<article class="yt">
  <span class="badge">{{badge}}</span>
  <h1>{{headline}}</h1>
  <p>{{subtext}}</p>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #09090b; color: #fff; }
.yt { width: 100%; height: 100%; padding: 72px; display: flex; flex-direction: column; justify-content: center; gap: 22px; background: radial-gradient(circle at 80% 30%, {{brand.accent_color}}88, transparent 50%), #09090b; }
.badge { align-self: flex-start; font-size: 22px; font-weight: 800; text-transform: uppercase; background: #facc15; color: #09090b; padding: 10px 22px; border-radius: 10px; }
h1 { font-size: 84px; line-height: 1.02; font-weight: 900; letter-spacing: -0.03em; max-width: 980px; }
p { font-size: 32px; color: #e4e4e7; font-weight: 600; }`,
    sample_data: {
      badge: "Tutorial · 12 Min",
      headline: "Build an AI Image API in 10 Minutes",
      subtext: "Full walkthrough with TypeScript, MCP & Webhooks"
    }
  },
  {
    slug: "tiktok-story-promo",
    name: "TikTok / Reel Story Promo",
    description: "Vertical 1080x1920 story graphic for mobile campaigns and product drops.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1920,
    page_format: "a4",
    landscape: false,
    html: `<article class="st">
  <span class="pill">{{promo_tag}}</span>
  <div class="center">
    <h1>{{headline}}</h1>
    <p>{{description}}</p>
  </div>
  <div class="cta">{{cta_label}}</div>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: {{brand.primary_color}}; color: #fff; }
.st { width: 100%; height: 100%; padding: 140px 84px; display: flex; flex-direction: column; justify-content: space-between; align-items: center; text-align: center; background: linear-gradient(180deg, #0f172a 0%, {{brand.primary_color}} 100%); }
.pill { font-size: 26px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; background: rgba(255,255,255,0.16); padding: 12px 28px; border-radius: 999px; }
.center { display: flex; flex-direction: column; gap: 32px; }
h1 { font-size: 92px; line-height: 1.05; font-weight: 900; letter-spacing: -0.03em; }
p { font-size: 36px; line-height: 1.4; color: rgba(255,255,255,0.88); }
.cta { font-size: 32px; font-weight: 800; background: #fff; color: #0f172a; padding: 26px 54px; border-radius: 999px; }`,
    sample_data: {
      promo_tag: "Limited Drop",
      headline: "Automate Your Social Reels",
      description: "Generate 100+ branded story graphics from a single spreadsheet in seconds.",
      cta_label: "Start Free Trial ↑"
    }
  },
  {
    slug: "pinterest-infographic",
    name: "Pinterest Listicle Pin",
    description: "1000x1500 vertical Pinterest pin with numbered checklist items.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1000,
    height: 1500,
    page_format: "a4",
    landscape: false,
    html: `<article class="pin">
  <header>
    <span class="kicker">{{kicker}}</span>
    <h1>{{title}}</h1>
  </header>
  <ol class="list">
    {{#each steps}}<li><strong>{{title}}</strong><span>{{note}}</span></li>{{/each}}
  </ol>
  <footer>{{default domain brand.name}}</footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #fff7ed; color: #1c1917; }
.pin { width: 100%; height: 100%; padding: 72px; display: flex; flex-direction: column; justify-content: space-between; }
.kicker { font-size: 20px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: {{brand.primary_color}}; }
h1 { font-size: 62px; line-height: 1.08; font-weight: 800; margin-top: 12px; }
.list { list-style: none; display: flex; flex-direction: column; gap: 22px; }
.list li { background: #fff; border: 1px solid #fed7aa; border-radius: 18px; padding: 26px 28px; }
.list strong { display: block; font-size: 28px; margin-bottom: 6px; }
.list span { font-size: 22px; color: #57534e; }
footer { text-align: center; font-size: 22px; font-weight: 700; color: {{brand.primary_color}}; }`,
    sample_data: {
      kicker: "Quick Checklist",
      title: "5 Ways to Speed Up Design Ops",
      domain: "renderstamp.com",
      steps: [
        { title: "1. Centralize Brand Kits", note: "Keep logos, hex colors, and fonts in one source of truth." },
        { title: "2. Templatize Recurring Assets", note: "Turn invoices, OG images, and ads into reusable JSON schemas." },
        { title: "3. Connect Your Data", note: "Trigger renders straight from Notion, Airtable, or n8n." }
      ]
    }
  },
  {
    slug: "twitter-thread-header",
    name: "X / Twitter Thread Header",
    description: "1200x675 crisp thread opener card designed for bookmarks and reposts.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 675,
    page_format: "a4",
    landscape: false,
    html: `<article class="tw">
  <span class="pill">{{thread_tag}}</span>
  <h1>{{headline}}</h1>
  <footer><span>{{author}}</span><span>{{handle}}</span></footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #111113; color: #fff; }
.tw { width: 100%; height: 100%; padding: 68px 72px; display: flex; flex-direction: column; justify-content: space-between; }
.pill { align-self: flex-start; font-size: 16px; font-weight: 700; color: #60a5fa; background: rgba(37,99,235,0.2); padding: 8px 18px; border-radius: 999px; }
h1 { font-size: 60px; line-height: 1.1; font-weight: 800; letter-spacing: -0.025em; }
footer { display: flex; justify-content: space-between; font-size: 22px; color: #a1a1aa; border-top: 1px solid #27272a; padding-top: 22px; }`,
    sample_data: {
      thread_tag: "Deep Dive Thread",
      headline: "How we cut PDF & image rendering costs by 94% on Cloudflare.",
      author: "RenderStamp Engineering",
      handle: "@renderstamp"
    }
  },
  {
    slug: "podcast-guest-card",
    name: "Podcast Guest Spotlight",
    description: "1080x1080 podcast episode cover with guest name, episode number, and show branding.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: `<article class="pod">
  <header class="top"><span>{{show_name}}</span><span class="ep">EP {{episode_number}}</span></header>
  <main><h1>{{episode_title}}</h1><p class="guest">Featuring {{guest_name}} · {{guest_role}}</p></main>
  <footer><span>Listen on Spotify & Apple Podcasts</span><span>{{duration}}</span></footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #1e1b4b; color: #fff; }
.pod { width: 100%; height: 100%; padding: 80px; display: flex; flex-direction: column; justify-content: space-between; background: radial-gradient(circle at top right, {{brand.accent_color}}66, transparent 55%), #0f172a; }
.top { display: flex; justify-content: space-between; align-items: center; font-size: 24px; font-weight: 700; }
.ep { background: {{brand.accent_color}}; padding: 8px 18px; border-radius: 999px; font-size: 20px; }
h1 { font-size: 66px; line-height: 1.08; font-weight: 800; margin-bottom: 24px; }
.guest { font-size: 28px; color: #cbd5e1; }
footer { display: flex; justify-content: space-between; font-size: 20px; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.16); padding-top: 24px; }`,
    sample_data: {
      show_name: "Ship & Scale",
      episode_number: "42",
      episode_title: "Designing APIs Developers Actually Love",
      guest_name: "Sarah Lin",
      guest_role: "CTO at EdgeFlow",
      duration: "38 min"
    }
  },

  /* ------------------------------------------------------------------ */
  /* E-commerce & Retail (6)                                            */
  /* ------------------------------------------------------------------ */
  {
    slug: "ecom-product-spotlight",
    name: "E-commerce Product Card",
    description: "1080x1080 product showcase with price, discount badge, and SKU.",
    category: "ecommerce",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: `<article class="prod">
  <header class="top"><span class="badge">{{badge}}</span><span class="sku">{{sku}}</span></header>
  <main><h1>{{product_name}}</h1><p>{{subtitle}}</p></main>
  <footer class="foot"><strong class="price">{{currency price "USD"}}</strong><span class="btn">{{cta}}</span></footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #fff; color: #111827; }
.prod { width: 100%; height: 100%; padding: 80px; display: flex; flex-direction: column; justify-content: space-between; border: 14px solid #f4f4f5; }
.top { display: flex; justify-content: space-between; align-items: center; }
.badge { font-size: 20px; font-weight: 700; background: {{brand.primary_color}}; color: #fff; padding: 8px 18px; border-radius: 999px; }
.sku { font-family: monospace; font-size: 18px; color: #71717a; }
h1 { font-size: 68px; line-height: 1.08; font-weight: 800; margin-bottom: 18px; }
p { font-size: 28px; color: #52525b; line-height: 1.4; }
.foot { display: flex; justify-content: space-between; align-items: center; border-top: 2px solid #f4f4f5; padding-top: 28px; }
.price { font-size: 54px; font-weight: 900; color: {{brand.primary_color}}; }
.btn { font-size: 24px; font-weight: 700; background: #111827; color: #fff; padding: 16px 32px; border-radius: 14px; }`,
    sample_data: {
      badge: "Bestseller",
      sku: "SKU-4920",
      product_name: "Studio Mechanical Keyboard",
      subtitle: "Wireless aluminum frame with hot-swappable tactile switches.",
      price: 189,
      cta: "Shop Now"
    }
  },
  {
    slug: "ecom-flash-sale-banner",
    name: "E-commerce Flash Sale Banner",
    description: "1200x628 promotional sale banner with promo code and discount headline.",
    category: "ecommerce",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 628,
    page_format: "a4",
    landscape: false,
    html: `<article class="sale">
  <span class="kicker">{{campaign_name}}</span>
  <h1>{{discount_headline}}</h1>
  <p>{{subtext}}</p>
  <div class="code">Use code: <strong>{{promo_code}}</strong></div>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #111827; color: #fff; }
.sale { width: 100%; height: 100%; padding: 64px 72px; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 18px; background: linear-gradient(135deg, #111827 0%, {{brand.primary_color}} 100%); }
.kicker { font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #fde047; }
h1 { font-size: 72px; font-weight: 900; line-height: 1.04; }
p { font-size: 24px; color: rgba(255,255,255,0.88); }
.code { margin-top: 8px; font-size: 22px; background: rgba(255,255,255,0.14); padding: 12px 24px; border-radius: 12px; border: 1px dashed rgba(255,255,255,0.45); }`,
    sample_data: {
      campaign_name: "48-Hour Flash Sale",
      discount_headline: "Save 30% Storewide",
      subtext: "Free express shipping on all orders over $75 through Sunday.",
      promo_code: "FLASH30"
    }
  },
  {
    slug: "ecom-order-receipt-pdf",
    name: "E-commerce Order Receipt (PDF)",
    description: "Clean A4 customer order confirmation and receipt PDF with line items.",
    category: "ecommerce",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: `<article class="rec">
  <header class="head">
    <div><h1>Order Receipt</h1><p>{{default store_name brand.name}}</p></div>
    <div class="meta"><strong>#{{order_number}}</strong><span>{{date order_date "medium"}}</span></div>
  </header>
  <p class="cust">Customer: <strong>{{customer_name}}</strong> · {{customer_email}}</p>
  <table>
    <thead><tr><th>Item</th><th>Qty</th><th>Price</th></tr></thead>
    <tbody>{{#each items}}<tr><td>{{name}}</td><td>{{qty}}</td><td>{{currency price "USD"}}</td></tr>{{/each}}</tbody>
  </table>
  <div class="tot"><span>Total Paid</span><strong>{{currency total "USD"}}</strong></div>
</article>`,
    css: `@page { size: A4; margin: 18mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #0f172a; font-size: 13px; }
.rec { display: flex; flex-direction: column; gap: 20px; }
.head { display: flex; justify-content: space-between; border-bottom: 2px solid {{brand.primary_color}}; padding-bottom: 14px; }
.head h1 { font-size: 24px; font-weight: 800; }
.meta { text-align: right; display: flex; flex-direction: column; gap: 2px; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e2e8f0; }
th:last-child, td:last-child { text-align: right; }
.tot { display: flex; justify-content: space-between; font-size: 18px; padding-top: 12px; border-top: 2px solid #0f172a; }`,
    sample_data: {
      store_name: "Nordic Goods",
      order_number: "ORD-88219",
      order_date: "2026-12-16",
      customer_name: "Liam Patel",
      customer_email: "liam@example.com",
      items: [
        { name: "Ceramic Pour-Over Set", qty: 1, price: 68 },
        { name: "Ethiopian Whole Bean (250g)", qty: 2, price: 36 }
      ],
      total: 104
    }
  },
  {
    slug: "ecom-packing-slip-pdf",
    name: "Warehouse Packing Slip (PDF)",
    description: "Printable A4 packing slip with Code128 barcode and item checklist.",
    category: "ecommerce",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: `<article class="slip">
  <header class="head">
    <div><h1>Packing Slip</h1><p>Order #{{order_id}}</p></div>
    <div>{{barcode order_id "code128"}}</div>
  </header>
  <p><strong>Ship To:</strong> {{ship_to}}</p>
  <table>
    <thead><tr><th>SKU</th><th>Product</th><th>Qty</th></tr></thead>
    <tbody>{{#each items}}<tr><td class="mono">{{sku}}</td><td>{{name}}</td><td>{{qty}}</td></tr>{{/each}}</tbody>
  </table>
</article>`,
    css: `@page { size: A4; margin: 16mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #111827; font-size: 13px; }
.slip { display: flex; flex-direction: column; gap: 18px; }
.head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #111827; padding-bottom: 12px; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 9px 8px; border-bottom: 1px solid #e5e7eb; }
.mono { font-family: monospace; }`,
    sample_data: {
      order_id: "PKG-20491",
      ship_to: "410 Market St, San Francisco, CA 94105",
      items: [
        { sku: "TEE-BLK-M", name: "Heavyweight Cotton Tee (M)", qty: 2 },
        { sku: "CAP-NVY", name: "Canvas Dad Cap (Navy)", qty: 1 }
      ]
    }
  },
  {
    slug: "ecom-gift-card",
    name: "Digital Gift Card",
    description: "1200x760 branded digital gift card with redemption code and value.",
    category: "ecommerce",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 760,
    page_format: "a4",
    landscape: false,
    html: `<article class="gc">
  <header class="top"><span>{{default store_name brand.name}}</span><span class="tag">Gift Card</span></header>
  <div class="val">{{currency amount "USD"}}</div>
  <footer class="foot"><span>For {{recipient}}</span><span class="code">{{gift_code}}</span></footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #0f172a; color: #fff; }
.gc { width: 100%; height: 100%; padding: 68px 76px; display: flex; flex-direction: column; justify-content: space-between; background: linear-gradient(135deg, {{brand.primary_color}} 0%, #0f172a 100%); }
.top { display: flex; justify-content: space-between; font-size: 26px; font-weight: 700; }
.tag { background: rgba(255,255,255,0.16); padding: 6px 18px; border-radius: 999px; font-size: 18px; }
.val { font-size: 112px; font-weight: 900; letter-spacing: -0.04em; }
.foot { display: flex; justify-content: space-between; align-items: center; font-size: 24px; border-top: 1px solid rgba(255,255,255,0.2); padding-top: 24px; }
.code { font-family: monospace; background: #fff; color: #0f172a; padding: 8px 18px; border-radius: 10px; font-weight: 800; }`,
    sample_data: {
      store_name: "Veloce Coffee",
      amount: 50,
      recipient: "Maya Lin",
      gift_code: "GIFT-9482-VELO"
    }
  },
  {
    slug: "ecom-review-testimonial",
    name: "Customer 5-Star Review Card",
    description: "1080x1080 social proof card featuring a verified customer review.",
    category: "ecommerce",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: `<article class="rev">
  <div class="stars">★★★★★</div>
  <blockquote>&ldquo;{{review_text}}&rdquo;</blockquote>
  <footer><strong>{{reviewer_name}}</strong><span>Verified Buyer · {{product_name}}</span></footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #fff; color: #111827; }
.rev { width: 100%; height: 100%; padding: 92px; display: flex; flex-direction: column; justify-content: space-between; border-bottom: 18px solid {{brand.primary_color}}; }
.stars { font-size: 46px; color: #f59e0b; letter-spacing: 6px; }
blockquote { font-size: 48px; line-height: 1.25; font-weight: 700; }
footer strong { display: block; font-size: 26px; }
footer span { font-size: 20px; color: #6b7280; }`,
    sample_data: {
      review_text: "Cut our packaging and shipping label workflow from two hours a day to under five minutes.",
      reviewer_name: "Daniel Brooks",
      product_name: "Pro Automation Suite"
    }
  },

  /* ------------------------------------------------------------------ */
  /* Real Estate & Local (4)                                            */
  /* ------------------------------------------------------------------ */
  {
    slug: "realestate-listing-card",
    name: "Real Estate Listing Card",
    description: "1080x1080 property card with price, beds, baths, sqft, and neighborhood.",
    category: "real-estate",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: `<article class="re">
  <header class="top"><span class="badge">{{status}}</span><span>{{city}}</span></header>
  <main><div class="price">{{currency price "USD"}}</div><h1>{{address}}</h1></main>
  <footer class="specs">
    <div><strong>{{beds}}</strong><span>Beds</span></div>
    <div><strong>{{baths}}</strong><span>Baths</span></div>
    <div><strong>{{number sqft}}</strong><span>Sq Ft</span></div>
  </footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #0f172a; color: #fff; }
.re { width: 100%; height: 100%; padding: 84px; display: flex; flex-direction: column; justify-content: space-between; background: linear-gradient(155deg, #0f172a 0%, #1e293b 100%); }
.top { display: flex; justify-content: space-between; align-items: center; font-size: 24px; color: #cbd5e1; }
.badge { background: {{brand.primary_color}}; color: #fff; padding: 8px 20px; border-radius: 999px; font-weight: 700; font-size: 20px; }
.price { font-size: 74px; font-weight: 900; color: #93c5fd; margin-bottom: 12px; }
h1 { font-size: 54px; line-height: 1.15; font-weight: 700; }
.specs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; border-top: 1px solid rgba(255,255,255,0.18); padding-top: 28px; }
.specs strong { display: block; font-size: 40px; font-weight: 800; }
.specs span { font-size: 18px; color: #94a3b8; text-transform: uppercase; }`,
    sample_data: {
      status: "Just Listed",
      city: "Austin, TX",
      price: 895000,
      address: "1408 Barton Springs Rd",
      beds: 4,
      baths: 3,
      sqft: 2840
    }
  },
  {
    slug: "realestate-open-house-flyer",
    name: "Open House Flyer (PDF)",
    description: "Printable A4 open house sheet with property highlights and QR tour link.",
    category: "real-estate",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: `<article class="flyer">
  <header class="head"><span class="kicker">Open House · {{open_hours}}</span><h1>{{address}}</h1><p class="price">{{currency price "USD"}}</p></header>
  <p class="desc">{{description}}</p>
  <footer class="foot"><div><strong>{{agent_name}}</strong><p>{{agent_phone}}</p></div><div>{{qr tour_url size=88 margin=1}}</div></footer>
</article>`,
    css: `@page { size: A4; margin: 18mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #0f172a; }
.flyer { display: flex; flex-direction: column; gap: 28px; }
.kicker { font-size: 12px; font-weight: 700; text-transform: uppercase; color: {{brand.primary_color}}; }
.head h1 { font-size: 32px; font-weight: 800; margin: 6px 0; }
.price { font-size: 28px; font-weight: 800; color: {{brand.primary_color}}; }
.desc { font-size: 14px; line-height: 1.6; color: #334155; }
.foot { display: flex; justify-content: space-between; align-items: center; border-top: 2px solid #e2e8f0; padding-top: 18px; }`,
    sample_data: {
      open_hours: "Sunday 1:00 PM - 4:00 PM",
      address: "742 Evergreen Terrace, Seattle",
      price: 1150000,
      description: "Sun-drenched modern Craftsman with chef's kitchen, cedar deck, and detached studio office.",
      agent_name: "Claire Bennett",
      agent_phone: "(206) 555-0194",
      tour_url: "https://example.com/tour/742"
    }
  },
  {
    slug: "restaurant-menu-pdf",
    name: "Restaurant Menu Sheet (PDF)",
    description: "Clean A4 hospitality menu with section dishes and pricing.",
    category: "local",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: `<article class="menu">
  <header><h1>{{restaurant_name}}</h1><p>{{subtitle}}</p></header>
  <section class="items">
    {{#each dishes}}
    <div class="row"><div><strong>{{name}}</strong><p>{{description}}</p></div><span class="pr">{{currency price "USD"}}</span></div>
    {{/each}}
  </section>
</article>`,
    css: `@page { size: A4; margin: 18mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #1c1917; }
.menu { display: flex; flex-direction: column; gap: 22px; }
header { text-align: center; border-bottom: 2px solid {{brand.primary_color}}; padding-bottom: 14px; }
header h1 { font-size: 32px; }
header p { color: #78716c; font-size: 13px; margin-top: 4px; }
.row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px dashed #d6d3d1; }
.row p { font-size: 12px; color: #57534e; margin-top: 3px; }
.pr { font-weight: 700; }`,
    sample_data: {
      restaurant_name: "Bistro Sol",
      subtitle: "Seasonal Dinner Menu",
      dishes: [
        { name: "Roasted Heirloom Carrots", description: "Whipped ricotta, pistachio dukkah, honey.", price: 14 },
        { name: "Pan-Seared Wild Salmon", description: "Fennel puree, charred lemon, herb oil.", price: 32 }
      ]
    }
  },
  {
    slug: "fitness-class-pass",
    name: "Fitness Studio Pass",
    description: "1080x1080 member pass card with QR check-in code and remaining credits.",
    category: "local",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: `<article class="pass">
  <header class="top"><span>{{studio_name}}</span><span class="tier">{{membership_tier}}</span></header>
  <main><h1>{{member_name}}</h1><p>{{credits_left}} classes remaining</p></main>
  <footer class="foot"><span>Scan at front desk</span><div>{{qr checkin_url size=150 margin=1}}</div></footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #111827; color: #fff; }
.pass { width: 100%; height: 100%; padding: 80px; display: flex; flex-direction: column; justify-content: space-between; }
.top { display: flex; justify-content: space-between; font-size: 26px; font-weight: 700; }
.tier { background: {{brand.primary_color}}; padding: 8px 20px; border-radius: 999px; font-size: 20px; }
h1 { font-size: 64px; font-weight: 800; margin-bottom: 12px; }
main p { font-size: 28px; color: #9ca3af; }
.foot { display: flex; justify-content: space-between; align-items: flex-end; border-top: 1px solid #374151; padding-top: 28px; font-size: 22px; color: #9ca3af; }`,
    sample_data: {
      studio_name: "Pulse Athletics",
      membership_tier: "All-Access",
      member_name: "Jordan Taylor",
      credits_left: 12,
      checkin_url: "https://example.com/checkin/jordan"
    }
  },

  /* ------------------------------------------------------------------ */
  /* Business & Finance PDFs (6)                                        */
  /* ------------------------------------------------------------------ */
  {
    slug: "consulting-proposal-pdf",
    name: "Consulting Proposal (PDF)",
    description: "Client-ready A4 project proposal with scope milestones and investment summary.",
    category: "business",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: `<article class="prop">
  <header class="head"><span class="kicker">Project Proposal</span><h1>{{project_title}}</h1><p>Prepared for {{client_name}} · {{date issue_date "long"}}</p></header>
  <section>{{markdown scope_md}}</section>
  <section class="total"><span>Estimated Investment</span><strong>{{currency total_fee "USD"}}</strong></section>
</article>`,
    css: `@page { size: A4; margin: 18mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #0f172a; font-size: 13px; line-height: 1.6; }
.prop { display: flex; flex-direction: column; gap: 22px; }
.head { border-bottom: 3px solid {{brand.primary_color}}; padding-bottom: 16px; }
.kicker { font-size: 11px; font-weight: 700; text-transform: uppercase; color: {{brand.primary_color}}; }
.head h1 { font-size: 28px; font-weight: 800; margin: 6px 0; }
.total { display: flex; justify-content: space-between; align-items: center; background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px 20px; border-radius: 10px; font-size: 16px; }`,
    sample_data: {
      project_title: "Design System & API Modernization",
      client_name: "Horizon Fintech",
      issue_date: "2026-12-16",
      scope_md: "## Deliverables\n- Unified component library\n- Automated PDF statement pipeline\n- Full CI/CD verification suite",
      total_fee: 18500
    }
  },
  {
    slug: "monthly-kpi-report-pdf",
    name: "Monthly KPI Executive Report (PDF)",
    description: "Board-ready A4 monthly report with donut chart breakdown and revenue table.",
    category: "business",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: `<article class="rep">
  <header class="head"><h1>{{report_title}}</h1><span>{{period}}</span></header>
  <section class="chart">{{chart revenue_mix type="donut" color=brand.primary_color}}</section>
  <section>
    <table>
      <thead><tr><th>Segment</th><th>Revenue</th></tr></thead>
      <tbody>{{#each revenue_mix}}<tr><td>{{label}}</td><td>{{currency value "USD"}}</td></tr>{{/each}}</tbody>
    </table>
  </section>
</article>`,
    css: `@page { size: A4; margin: 18mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #0f172a; font-size: 13px; }
.rep { display: flex; flex-direction: column; gap: 22px; }
.head { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid {{brand.primary_color}}; padding-bottom: 12px; }
.chart svg { width: 100%; max-width: 480px; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e2e8f0; }
th:last-child, td:last-child { text-align: right; }`,
    sample_data: {
      report_title: "Executive Revenue Report",
      period: "December 2026",
      revenue_mix: [
        { label: "Enterprise", value: 84000 },
        { label: "Growth", value: 46000 },
        { label: "Starter", value: 19500 },
        { label: "Credits", value: 11200 }
      ]
    }
  },
  {
    slug: "purchase-order-pdf",
    name: "Purchase Order (PDF)",
    description: "Standardized A4 B2B purchase order with vendor details and line items.",
    category: "business",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: `<article class="po">
  <header class="head"><h1>Purchase Order</h1><span class="mono">{{po_number}}</span></header>
  <p><strong>Vendor:</strong> {{vendor_name}} · <strong>Delivery Date:</strong> {{date delivery_date "medium"}}</p>
  <table>
    <thead><tr><th>Description</th><th>Qty</th><th>Unit Price</th></tr></thead>
    <tbody>{{#each items}}<tr><td>{{description}}</td><td>{{qty}}</td><td>{{currency unit_price "USD"}}</td></tr>{{/each}}</tbody>
  </table>
  <div class="tot"><span>Total PO Amount</span><strong>{{currency total "USD"}}</strong></div>
</article>`,
    css: `@page { size: A4; margin: 18mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #0f172a; font-size: 13px; }
.po { display: flex; flex-direction: column; gap: 20px; }
.head { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 12px; }
.mono { font-family: monospace; font-size: 16px; font-weight: 700; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e2e8f0; }
th:last-child, td:last-child { text-align: right; }
.tot { display: flex; justify-content: space-between; font-size: 16px; padding-top: 10px; border-top: 2px solid #0f172a; }`,
    sample_data: {
      po_number: "PO-2026-091",
      vendor_name: "Cloud Hardware Supply Co.",
      delivery_date: "2026-12-28",
      items: [
        { description: "27-inch 4K Reference Monitor", qty: 4, unit_price: 540 },
        { description: "USB-C Thunderbolt Dock", qty: 4, unit_price: 210 }
      ],
      total: 3000
    }
  },
  {
    slug: "expense-reimbursement-pdf",
    name: "Expense Report (PDF)",
    description: "Employee expense reimbursement summary PDF with itemized receipts.",
    category: "business",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: `<article class="exp">
  <header class="head"><h1>Expense Report</h1><span>{{employee_name}} · {{department}}</span></header>
  <table>
    <thead><tr><th>Date</th><th>Category</th><th>Amount</th></tr></thead>
    <tbody>{{#each expenses}}<tr><td>{{date}}</td><td>{{category}}</td><td>{{currency amount "USD"}}</td></tr>{{/each}}</tbody>
  </table>
  <div class="tot"><span>Total Reimbursement</span><strong>{{currency total "USD"}}</strong></div>
</article>`,
    css: `@page { size: A4; margin: 18mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #0f172a; font-size: 13px; }
.exp { display: flex; flex-direction: column; gap: 18px; }
.head { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid {{brand.primary_color}}; padding-bottom: 12px; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e2e8f0; }
th:last-child, td:last-child { text-align: right; }
.tot { display: flex; justify-content: space-between; font-size: 16px; font-weight: 700; }`,
    sample_data: {
      employee_name: "Noah Kim",
      department: "Engineering",
      expenses: [
        { date: "2026-12-10", category: "Cloudflare Summit Flight", amount: 420 },
        { date: "2026-12-11", category: "Hotel (2 Nights)", amount: 380 }
      ],
      total: 800
    }
  },
  {
    slug: "nda-agreement-pdf",
    name: "Mutual NDA Agreement (PDF)",
    description: "Clean A4 legal NDA document with party blocks and signature lines.",
    category: "business",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: `<article class="nda">
  <h1>Mutual Non-Disclosure Agreement</h1>
  <p>Effective Date: <strong>{{date effective_date "long"}}</strong></p>
  <p>Between <strong>{{party_a}}</strong> and <strong>{{party_b}}</strong>.</p>
  <section class="body">{{markdown terms_md}}</section>
  <footer class="sigs">
    <div><div class="line"></div><span>{{party_a}}</span></div>
    <div><div class="line"></div><span>{{party_b}}</span></div>
  </footer>
</article>`,
    css: `@page { size: A4; margin: 20mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #111827; font-size: 13px; line-height: 1.65; }
.nda { display: flex; flex-direction: column; gap: 18px; }
h1 { font-size: 22px; border-bottom: 1px solid #d1d5db; padding-bottom: 10px; }
.sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 48px; }
.line { border-bottom: 1px solid #111827; height: 32px; margin-bottom: 6px; }`,
    sample_data: {
      effective_date: "2026-12-16",
      party_a: "RenderStamp Inc.",
      party_b: "Acme Partner Labs",
      terms_md: "Both parties agree to protect confidential technical and commercial information shared during evaluation for a period of 3 years."
    }
  },
  {
    slug: "quarterly-board-deck-cover",
    name: "Board Deck Cover Slide",
    description: "1920x1080 widescreen presentation title slide for QBRs and investor updates.",
    category: "business",
    kind: "image",
    default_format: "png",
    width: 1920,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: `<article class="deck">
  <span class="kicker">{{quarter}}</span>
  <h1>{{title}}</h1>
  <p>{{subtitle}}</p>
  <footer><span>{{presenter}}</span><span>Confidential</span></footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #0f172a; color: #fff; }
.deck { width: 100%; height: 100%; padding: 120px 140px; display: flex; flex-direction: column; justify-content: space-between; background: linear-gradient(135deg, #09090b 0%, {{brand.primary_color}} 100%); }
.kicker { font-size: 28px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; color: #93c5fd; }
h1 { font-size: 112px; font-weight: 900; line-height: 1.05; letter-spacing: -0.03em; max-width: 1400px; }
p { font-size: 40px; color: rgba(255,255,255,0.85); }
footer { display: flex; justify-content: space-between; font-size: 28px; color: rgba(255,255,255,0.7); border-top: 1px solid rgba(255,255,255,0.2); padding-top: 32px; }`,
    sample_data: {
      quarter: "Q4 2026 Board Review",
      title: "Scaling RenderStamp to $1M ARR",
      subtitle: "Product velocity, unit economics, and 2027 roadmap",
      presenter: "Executive Leadership Team"
    }
  },

  /* ------------------------------------------------------------------ */
  /* Events & Credentials (6)                                           */
  /* ------------------------------------------------------------------ */
  {
    slug: "conference-speaker-card",
    name: "Conference Speaker Announcement",
    description: "1200x675 speaker spotlight card for tech conferences and summits.",
    category: "events",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 675,
    page_format: "a4",
    landscape: false,
    html: `<article class="spk">
  <header class="top"><span>{{event_name}}</span><span class="pill">{{track}}</span></header>
  <main><h1>{{talk_title}}</h1><p class="who">{{speaker_name}} · {{speaker_company}}</p></main>
  <footer><span>{{date event_date "long"}}</span><span>{{location}}</span></footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #111827; color: #fff; }
.spk { width: 100%; height: 100%; padding: 64px 72px; display: flex; flex-direction: column; justify-content: space-between; border-top: 12px solid {{brand.accent_color}}; }
.top { display: flex; justify-content: space-between; font-size: 22px; font-weight: 700; }
.pill { background: {{brand.accent_color}}; padding: 6px 16px; border-radius: 999px; font-size: 16px; }
h1 { font-size: 54px; line-height: 1.12; font-weight: 800; margin-bottom: 16px; }
.who { font-size: 26px; color: #93c5fd; font-weight: 600; }
footer { display: flex; justify-content: space-between; font-size: 20px; color: #9ca3af; border-top: 1px solid #374151; padding-top: 20px; }`,
    sample_data: {
      event_name: "EdgeConf 2026",
      track: "AI Infrastructure",
      talk_title: "Sub-200ms Browser Rendering at Global Edge Scale",
      speaker_name: "Alex Rivera",
      speaker_company: "RenderStamp",
      event_date: "2026-12-18",
      location: "San Francisco, CA"
    }
  },
  {
    slug: "webinar-invite-banner",
    name: "Webinar Registration Banner",
    description: "1200x628 live webinar invite card with date, time, and registration CTA.",
    category: "events",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 628,
    page_format: "a4",
    landscape: false,
    html: `<article class="web">
  <span class="pill">Live Webinar · {{event_time}}</span>
  <h1>{{title}}</h1>
  <p>Hosted by {{host_name}}</p>
  <div class="cta">Save Your Seat →</div>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #fff; color: #0f172a; }
.web { width: 100%; height: 100%; padding: 64px 72px; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 18px; border: 14px solid {{brand.primary_color}}; }
.pill { font-size: 16px; font-weight: 700; color: {{brand.primary_color}}; background: #eff6ff; padding: 8px 18px; border-radius: 999px; }
h1 { font-size: 56px; line-height: 1.1; font-weight: 800; }
p { font-size: 24px; color: #475569; }
.cta { margin-top: 10px; font-size: 20px; font-weight: 700; background: {{brand.primary_color}}; color: #fff; padding: 14px 28px; border-radius: 12px; }`,
    sample_data: {
      event_time: "Thu, Dec 18 · 10:00 AM PT",
      title: "Automating 10,000+ Monthly Graphics with MCP & Webhooks",
      host_name: "Samira Patel, Developer Advocate"
    }
  },
  {
    slug: "workshop-badge-pdf",
    name: "Attendee Conference Badge (PDF)",
    description: "Printable conference lanyard badge with QR vCard and attendee role.",
    category: "events",
    kind: "pdf",
    default_format: "pdf",
    width: 400,
    height: 600,
    page_format: "custom",
    landscape: false,
    html: `<article class="badge">
  <header class="top">{{event_name}}</header>
  <main><h1>{{attendee_name}}</h1><p>{{company}}</p><span class="role">{{role_tag}}</span></main>
  <footer>{{qr badge_url size=100 margin=1}}</footer>
</article>`,
    css: `@page { size: 105mm 148mm; margin: 8mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #0f172a; }
.badge { display: flex; flex-direction: column; justify-content: space-between; min-height: 130mm; border: 2px solid {{brand.primary_color}}; border-radius: 12px; padding: 18px; text-align: center; }
.top { font-size: 14px; font-weight: 800; text-transform: uppercase; color: {{brand.primary_color}}; }
h1 { font-size: 24px; font-weight: 800; margin-bottom: 4px; }
main p { font-size: 13px; color: #475569; margin-bottom: 12px; }
.role { display: inline-block; background: {{brand.primary_color}}; color: #fff; padding: 5px 14px; border-radius: 999px; font-size: 11px; font-weight: 700; }`,
    sample_data: {
      event_name: "CloudNative Day 2026",
      attendee_name: "Priya Nair",
      company: "ScaleOps Inc.",
      role_tag: "Speaker",
      badge_url: "https://example.com/attendee/priya"
    }
  },
  {
    slug: "course-completion-cert",
    name: "Course Completion Certificate (PDF)",
    description: "Landscape A4 certificate of completion for online courses and bootcamps.",
    category: "events",
    kind: "pdf",
    default_format: "pdf",
    width: 1123,
    height: 794,
    page_format: "a4",
    landscape: true,
    html: `<article class="cert">
  <span class="kicker">Certificate of Completion</span>
  <h1>{{recipient_name}}</h1>
  <p>has successfully completed <strong>{{course_title}}</strong> on {{date completed_at "long"}}.</p>
  <footer class="foot"><span>{{instructor_name}} · Lead Instructor</span><span>ID: {{certificate_id}}</span></footer>
</article>`,
    css: `@page { size: A4 landscape; margin: 14mm; }
@media screen { body { padding: 14mm; } }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: {{brand.font_stack}}; color: #0f172a; }
.cert { border: 6px double {{brand.primary_color}}; padding: 48px 64px; min-height: 178mm; display: flex; flex-direction: column; justify-content: space-between; text-align: center; }
.kicker { font-size: 15px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.14em; color: {{brand.primary_color}}; }
h1 { font-size: 48px; font-weight: 800; }
p { font-size: 18px; color: #334155; }
.foot { display: flex; justify-content: space-between; border-top: 1px solid #cbd5e1; padding-top: 16px; font-size: 13px; color: #475569; }`,
    sample_data: {
      recipient_name: "Devon Brooks",
      course_title: "Full-Stack Cloudflare Workers & AI Agents",
      completed_at: "2026-12-16",
      instructor_name: "Dr. Hannah Kim",
      certificate_id: "CERT-2026-9941"
    }
  },
  {
    slug: "hackathon-winner-award",
    name: "Hackathon Winner Award",
    description: "1200x675 shareable winner card for hackathons and community awards.",
    category: "events",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 675,
    page_format: "a4",
    landscape: false,
    html: `<article class="aw">
  <span class="pill">{{placement}}</span>
  <h1>{{team_name}}</h1>
  <p>{{project_name}} — {{event_name}}</p>
  <footer><span>Prize: {{prize}}</span><span>{{date award_date "medium"}}</span></footer>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #09090b; color: #fff; }
.aw { width: 100%; height: 100%; padding: 64px 72px; display: flex; flex-direction: column; justify-content: space-between; background: radial-gradient(circle at 80% 20%, #f59e0b55, transparent 48%), #09090b; }
.pill { align-self: flex-start; background: #f59e0b; color: #09090b; font-size: 18px; font-weight: 800; padding: 8px 20px; border-radius: 999px; }
h1 { font-size: 72px; font-weight: 900; }
p { font-size: 28px; color: #e4e4e7; }
footer { display: flex; justify-content: space-between; font-size: 22px; color: #a1a1aa; border-top: 1px solid #27272a; padding-top: 22px; }`,
    sample_data: {
      placement: "1st Place · Overall Winner",
      team_name: "Team Hyperion",
      project_name: "Autonomous Design QA Agent",
      event_name: "AI Builders Hackathon 2026",
      prize: "$10,000 + 100k Credits",
      award_date: "2026-12-15"
    }
  },
  {
    slug: "vip-boarding-pass",
    name: "VIP Event Boarding Pass",
    description: "1200x480 horizontal ticket & boarding pass graphic with barcode.",
    category: "events",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 480,
    page_format: "a4",
    landscape: false,
    html: `<article class="bp">
  <div class="left">
    <span class="kicker">{{event_name}} · VIP</span>
    <h1>{{guest_name}}</h1>
    <p>Gate {{gate}} · Seat {{seat}} · {{date event_date "medium"}}</p>
  </div>
  <div class="right">{{barcode ticket_code "code128"}}</div>
</article>`,
    css: `* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; font-family: {{brand.font_stack}}; background: #f8fafc; color: #0f172a; }
.bp { width: 100%; height: 100%; padding: 52px 64px; display: flex; justify-content: space-between; align-items: center; border-left: 18px solid {{brand.primary_color}}; }
.kicker { font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: {{brand.primary_color}}; }
h1 { font-size: 56px; font-weight: 900; margin: 10px 0; }
.left p { font-size: 24px; color: #475569; }`,
    sample_data: {
      event_name: "RenderStamp Summit",
      guest_name: "Taylor Morgan",
      gate: "A4",
      seat: "12B",
      event_date: "2026-12-20",
      ticket_code: "VIP-849201"
    }
  }
];
