/**
 * Built-in social and marketing image templates (v1.0 flagship set).
 *
 *   og-blog-dark            1200 x 630  Open Graph card for blog posts
 *   social-quote-square     1080 x 1080 testimonial / quote graphic
 *   social-carousel-slide   1080 x 1350 LinkedIn / Instagram carousel slide
 *   ecommerce-promo-banner  1200 x 628  product sale banner
 *
 * Image templates fill a fixed viewport exactly (no scrollbars), re-skin from
 * the Brand Kit via {{brand.*}} CSS variables and degrade gracefully when an
 * optional image is missing. Sample images are inline SVG data URIs so
 * previews and tests never need network access.
 */

import type { BuiltinTemplateSpec } from "./index.js";

/**
 * Encodes an SVG document as a data:image/svg+xml URI accepted by the
 * sanitizer, AssetUrlSchema and Browser Run.
 */
export function svgDataUri(svg: string): string {
  const encoded = encodeURIComponent(svg.replace(/\s+/g, " ").trim())
    .replace(/'/g, "%27")
    .replace(/\(/g, "%28")
    .replace(/\)/g, "%29");
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}

function avatarSvg(initials: string, from: string, to: string): string {
  return svgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
      `<rect width="256" height="256" fill="url(#g)"/>` +
      `<text x="128" y="128" dy=".35em" text-anchor="middle" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="96" font-weight="700" fill="#ffffff">${initials}</text>` +
      `</svg>`
  );
}

const SAMPLE_AVATAR_MAYA = avatarSvg("MR", "#6366f1", "#ec4899");
const SAMPLE_AVATAR_SARAH = avatarSvg("SK", "#0ea5e9", "#22c55e");
const SAMPLE_AVATAR_ALEX = avatarSvg("AC", "#f97316", "#eab308");

const SAMPLE_PRODUCT_HEADPHONES = svgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">` +
    `<defs>` +
    `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset="1" stop-color="#e2e8f0"/></linearGradient>` +
    `<linearGradient id="band" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#334155"/></linearGradient>` +
    `<linearGradient id="cup" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#312e81"/></linearGradient>` +
    `</defs>` +
    `<rect width="640" height="640" fill="url(#bg)"/>` +
    `<ellipse cx="320" cy="560" rx="200" ry="22" fill="#0f172a" opacity=".12"/>` +
    `<path d="M150 360 C150 190 230 120 320 120 C410 120 490 190 490 360" fill="none" stroke="url(#band)" stroke-width="34" stroke-linecap="round"/>` +
    `<rect x="110" y="330" width="110" height="180" rx="48" fill="url(#cup)"/>` +
    `<rect x="420" y="330" width="110" height="180" rx="48" fill="url(#cup)"/>` +
    `<rect x="140" y="360" width="50" height="120" rx="22" fill="#a5b4fc" opacity=".55"/>` +
    `<rect x="450" y="360" width="50" height="120" rx="22" fill="#a5b4fc" opacity=".55"/>` +
    `</svg>`
);

const FONT_PRECONNECT =
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous">\n';

function fontLinks(families: string): string {
  return (
    FONT_PRECONNECT +
    `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families}&display=swap" crossorigin="anonymous">\n`
  );
}

const BRAND_VARS =
  ":root{--tpl-primary:{{brand.primary_color}};--tpl-accent:{{brand.accent_color}};" +
  "--tpl-text:{{brand.text_color}};--tpl-font:{{brand.font_stack}}}\n";

function imageBase(_width: number, _height: number): string {
  return `*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#ffffff}
body{font-family:var(--tpl-font);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
img{display:block;max-width:100%}
.clamp-2,.clamp-3,.clamp-4,.clamp-6{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
.clamp-2{-webkit-line-clamp:2}
.clamp-3{-webkit-line-clamp:3}
.clamp-4{-webkit-line-clamp:4}
.clamp-6{-webkit-line-clamp:6}
`;
}

const PERSON_ICON_SVG =
  '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><circle cx="12" cy="9" r="4" fill="currentColor"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" fill="currentColor"/></svg>';

const STAR_PATH =
  "M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z";

function starRow(className: string): string {
  const star = `<svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><path d="${STAR_PATH}"/></svg>`;
  return `<div class="${className}">${star}${star}${star}${star}${star}</div>`;
}

/* ------------------------------------------------------------------ */
/* og-blog-dark                                                        */
/* ------------------------------------------------------------------ */

const OG_BLOG_DARK_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700")}<div class="og">
  <div class="og-grid" aria-hidden="true"></div>
  <div class="og-glow" aria-hidden="true"></div>
  <header class="og-top">
    <span class="og-pill">{{default category "Engineering"}}</span>
    <span class="og-domain">{{#if logo_url}}<img class="og-logo" src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img class="og-logo" src="{{brand.logo_url}}" alt="">{{/if}}{{/if}}<span>{{default domain brand.name}}</span></span>
  </header>
  <main class="og-body">
    <h1 class="og-title clamp-3">{{title}}</h1>
    {{#if excerpt}}<p class="og-excerpt clamp-2">{{excerpt}}</p>{{/if}}
  </main>
  <footer class="og-foot">
    <div class="og-avatar">{{#if author_avatar_url}}<img src="{{author_avatar_url}}" alt="">{{else}}${PERSON_ICON_SVG}{{/if}}</div>
    <div class="og-author">
      <div class="og-name">{{author_name}}</div>
      <div class="og-meta">{{#if published_at}}<span>{{date published_at "medium"}}</span>{{/if}}{{#if read_time}}<span class="og-sep"></span><span>{{read_time}}</span>{{/if}}</div>
    </div>
  </footer>
</div>
`;

const OG_BLOG_DARK_CSS = `${BRAND_VARS}${imageBase(1200, 630)}
.og{position:relative;width:100%;height:100%;padding:60px 72px 56px;display:flex;flex-direction:column;overflow:hidden;color:#f8fafc;background:linear-gradient(140deg,#070b18 0%,color-mix(in srgb,var(--tpl-primary) 45%,#070b18) 100%)}
.og-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:48px 48px}
.og-glow{position:absolute;top:-220px;right:-160px;width:640px;height:640px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--tpl-accent) 70%,transparent) 0,transparent 68%);opacity:.85}
.og-top,.og-body,.og-foot{position:relative}
.og-top{display:flex;justify-content:space-between;align-items:center;gap:24px}
.og-pill{padding:10px 22px;border-radius:999px;font-size:20px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#ffffff;background:var(--tpl-accent);box-shadow:0 10px 30px color-mix(in srgb,var(--tpl-accent) 45%,transparent)}
.og-domain{display:flex;align-items:center;gap:12px;padding:10px 18px;border:1px solid rgba(255,255,255,.18);border-radius:999px;font-size:20px;font-weight:600;color:#e2e8f0;background:rgba(15,23,42,.45)}
.og-domain:empty{display:none}
.og-logo{height:28px;width:auto;max-width:120px;object-fit:contain}
.og-body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:22px;padding:28px 0}
.og-title{margin:0;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:62px;font-weight:800;line-height:1.08;letter-spacing:-.025em;color:#ffffff}
.og-excerpt{margin:0;max-width:940px;font-size:26px;line-height:1.45;color:#cbd5e1}
.og-foot{display:flex;align-items:center;gap:20px}
.og-avatar{width:68px;height:68px;flex:0 0 68px;border-radius:50%;overflow:hidden;padding:0;color:#94a3b8;background:#1e293b;border:3px solid color-mix(in srgb,var(--tpl-accent) 80%,#ffffff)}
.og-avatar img{width:100%;height:100%;object-fit:cover}
.og-name{font-size:24px;font-weight:700;color:#ffffff}
.og-meta{display:flex;align-items:center;gap:12px;margin-top:4px;font-size:19px;color:#94a3b8}
.og-sep{width:6px;height:6px;border-radius:50%;background:var(--tpl-accent)}
.og-meta span:first-child.og-sep{display:none}
`;

/* ------------------------------------------------------------------ */
/* social-quote-square                                                 */
/* ------------------------------------------------------------------ */

const SOCIAL_QUOTE_SQUARE_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700")}<div class="sq">
  <div class="sq-blob" aria-hidden="true"></div>
  <div class="sq-card">
    <div class="sq-head">
      <svg class="sq-mark" viewBox="0 0 64 48" width="112" height="84" aria-hidden="true"><path d="M0 48V27C0 11.6 8.2 2.6 24.6 0l2.3 7.2C18.5 9.4 14.4 14 14 21h12v27H0zm37 0V27c0-15.4 8.2-24.4 24.6-27l2.4 7.2C55.5 9.4 51.4 14 51 21h12v27H37z"/></svg>
      <div class="sq-stars">
        ${starRow("sq-stars-base")}
        <div class="sq-stars-fill" style="width:calc({{default rating 5}} * 20%)">${starRow("sq-stars-top")}</div>
      </div>
    </div>
    <blockquote class="sq-quote clamp-6">{{quote}}</blockquote>
    <footer class="sq-author">
      <div class="sq-avatar">{{#if author_photo_url}}<img src="{{author_photo_url}}" alt="">{{else}}${PERSON_ICON_SVG}{{/if}}</div>
      <div class="sq-who">
        <div class="sq-name">{{author_name}}</div>
        <div class="sq-role">{{author_role}}{{#if author_company}} &middot; {{author_company}}{{/if}}</div>
      </div>
      <div class="sq-brand">{{#if logo_url}}<img src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img src="{{brand.logo_url}}" alt="">{{else}}<span>{{brand.name}}</span>{{/if}}{{/if}}</div>
    </footer>
  </div>
</div>
`;

const SOCIAL_QUOTE_SQUARE_CSS = `${BRAND_VARS}${imageBase(1080, 1080)}
.sq{position:relative;width:100%;height:100%;padding:84px;overflow:hidden;background:linear-gradient(160deg,color-mix(in srgb,var(--tpl-primary) 92%,#000000) 0%,var(--tpl-primary) 55%,color-mix(in srgb,var(--tpl-primary) 60%,var(--tpl-accent)) 100%)}
.sq-blob{position:absolute;right:-180px;bottom:-200px;width:620px;height:620px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--tpl-accent) 75%,transparent) 0,transparent 70%)}
.sq-card{position:relative;height:100%;padding:72px 76px 64px;display:flex;flex-direction:column;border-radius:44px;color:var(--tpl-text);background:#ffffff;box-shadow:0 40px 90px rgba(2,6,23,.35)}
.sq-head{display:flex;justify-content:space-between;align-items:flex-start}
.sq-mark{fill:var(--tpl-accent)}
.sq-stars{position:relative;margin-top:14px}
.sq-stars svg{display:block;flex:0 0 44px}
.sq-stars-base,.sq-stars-top{display:flex;gap:6px;width:244px}
.sq-stars-base{fill:#e2e8f0}
.sq-stars-top{fill:#f59e0b}
.sq-stars-fill{position:absolute;top:0;left:0;width:100%;max-width:100%;overflow:hidden}
.sq-quote{flex:1;margin:44px 0 0;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:46px;font-weight:700;line-height:1.32;letter-spacing:-.015em;color:var(--tpl-text);-webkit-line-clamp:7}
.sq-author{display:flex;align-items:center;gap:26px;padding-top:36px;border-top:2px solid #eef2f7}
.sq-avatar{width:104px;height:104px;flex:0 0 104px;border-radius:50%;overflow:hidden;color:#94a3b8;background:#f1f5f9;border:5px solid color-mix(in srgb,var(--tpl-accent) 25%,#ffffff)}
.sq-avatar img{width:100%;height:100%;object-fit:cover}
.sq-who{flex:1;min-width:0}
.sq-name{font-size:34px;font-weight:800;color:var(--tpl-primary)}
.sq-role{margin-top:4px;font-size:25px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sq-brand{flex:0 0 auto;max-width:230px;font-size:24px;font-weight:800;letter-spacing:.04em;color:var(--tpl-accent);text-align:right}
.sq-brand img{max-height:56px;max-width:230px;object-fit:contain;margin-left:auto}
`;

/* ------------------------------------------------------------------ */
/* social-carousel-slide                                               */
/* ------------------------------------------------------------------ */

const SOCIAL_CAROUSEL_SLIDE_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700")}<div class="cs">
  <div class="cs-shape cs-shape-a" aria-hidden="true"></div>
  <div class="cs-shape cs-shape-b" aria-hidden="true"></div>
  <header class="cs-top">
    <div class="cs-brand">{{#if logo_url}}<img src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img src="{{brand.logo_url}}" alt="">{{else}}<span>{{brand.name}}</span>{{/if}}{{/if}}</div>
    <div class="cs-count">{{slide_number}} / {{total_slides}}</div>
  </header>
  <main class="cs-main">
    {{#if badge}}<span class="cs-badge">{{badge}}</span>{{/if}}
    <h1 class="cs-headline clamp-4">{{headline}}</h1>
    {{#if body}}<p class="cs-body clamp-4">{{body}}</p>{{/if}}
    {{#if points}}<ol class="cs-points">{{#each points}}<li><span class="cs-n">{{@number}}</span><span class="cs-t clamp-2">{{this}}</span></li>{{/each}}</ol>{{/if}}
    {{#if image_url}}<div class="cs-media"><img src="{{image_url}}" alt=""></div>{{/if}}
  </main>
  <footer class="cs-foot">
    <div class="cs-author">
      <div class="cs-avatar">{{#if author_avatar_url}}<img src="{{author_avatar_url}}" alt="">{{else}}${PERSON_ICON_SVG}{{/if}}</div>
      <div>
        <div class="cs-name">{{author_name}}</div>
        {{#if author_handle}}<div class="cs-handle">{{author_handle}}</div>{{/if}}
      </div>
    </div>
    {{#unless is_last_slide}}<div class="cs-swipe">{{default swipe_label "Swipe"}} <span aria-hidden="true">&rarr;</span></div>{{/unless}}
  </footer>
  <div class="cs-progress" aria-hidden="true"><span style="width:calc({{default slide_number 1}} / {{default total_slides 1}} * 100%)"></span></div>
</div>
`;

const SOCIAL_CAROUSEL_SLIDE_CSS = `${BRAND_VARS}${imageBase(1080, 1350)}
.cs{position:relative;width:100%;height:100%;padding:80px 88px 96px;display:flex;flex-direction:column;overflow:hidden;color:var(--tpl-text);background:linear-gradient(180deg,#ffffff 0%,color-mix(in srgb,var(--tpl-accent) 6%,#ffffff) 100%)}
.cs-shape{position:absolute;border-radius:50%}
.cs-shape-a{top:-260px;right:-220px;width:680px;height:680px;background:radial-gradient(circle,color-mix(in srgb,var(--tpl-accent) 30%,transparent) 0,transparent 70%)}
.cs-shape-b{bottom:-300px;left:-260px;width:720px;height:720px;background:radial-gradient(circle,color-mix(in srgb,var(--tpl-primary) 16%,transparent) 0,transparent 70%)}
.cs-top,.cs-main,.cs-foot{position:relative}
.cs-top{display:flex;justify-content:space-between;align-items:center;gap:24px}
.cs-brand{font-size:28px;font-weight:800;letter-spacing:.02em;color:var(--tpl-primary)}
.cs-brand img{max-height:60px;max-width:300px;object-fit:contain}
.cs-count{padding:12px 26px;border-radius:999px;font-size:26px;font-weight:800;letter-spacing:.06em;color:#ffffff;background:var(--tpl-primary)}
.cs-main{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:32px;padding:40px 0}
.cs-main>*{flex-shrink:0}
.cs-badge{align-self:flex-start;padding:12px 26px;border-radius:14px;font-size:24px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--tpl-accent);background:color-mix(in srgb,var(--tpl-accent) 12%,#ffffff)}
.cs-headline{margin:0;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:78px;font-weight:800;line-height:1.06;letter-spacing:-.03em;color:var(--tpl-primary)}
.cs-body{margin:0;font-size:34px;line-height:1.45;color:#475569}
.cs-points{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:20px}
.cs-points li{display:flex;align-items:center;gap:26px;padding:24px 30px;border-radius:24px;background:#ffffff;border:2px solid #eef2f7;box-shadow:0 12px 30px rgba(15,23,42,.06)}
.cs-n{flex:0 0 64px;height:64px;display:flex;align-items:center;justify-content:center;border-radius:18px;font-size:30px;font-weight:800;color:#ffffff;background:var(--tpl-accent)}
.cs-t{font-size:32px;font-weight:600;line-height:1.3;color:var(--tpl-text)}
.cs-media{flex:0 1 auto;min-height:0;max-height:440px;border-radius:28px;overflow:hidden;box-shadow:0 20px 50px rgba(15,23,42,.14)}
.cs-media img{width:100%;height:100%;max-height:440px;object-fit:cover}
.cs-foot{display:flex;justify-content:space-between;align-items:center;gap:24px;padding-top:32px;border-top:2px solid color-mix(in srgb,var(--tpl-primary) 12%,#ffffff)}
.cs-author{display:flex;align-items:center;gap:22px;min-width:0}
.cs-avatar{width:84px;height:84px;flex:0 0 84px;border-radius:50%;overflow:hidden;color:#94a3b8;background:#f1f5f9;border:4px solid #ffffff;box-shadow:0 6px 18px rgba(15,23,42,.12)}
.cs-avatar img{width:100%;height:100%;object-fit:cover}
.cs-name{font-size:30px;font-weight:800;color:var(--tpl-primary)}
.cs-handle{font-size:25px;color:#64748b}
.cs-swipe{flex:0 0 auto;padding:16px 30px;border-radius:999px;font-size:26px;font-weight:800;color:#ffffff;background:var(--tpl-accent)}
.cs-progress{position:absolute;left:0;right:0;bottom:0;height:14px;background:color-mix(in srgb,var(--tpl-primary) 10%,#ffffff)}
.cs-progress span{display:block;height:100%;width:100%;max-width:100%;background:var(--tpl-accent)}
`;

/* ------------------------------------------------------------------ */
/* ecommerce-promo-banner                                              */
/* ------------------------------------------------------------------ */

const ECOMMERCE_PROMO_BANNER_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700")}<div class="pb">
  <section class="pb-copy">
    <div class="pb-brand">{{#if logo_url}}<img src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img src="{{brand.logo_url}}" alt="">{{else}}<span>{{brand.name}}</span>{{/if}}{{/if}}</div>
    {{#if eyebrow}}<div class="pb-eyebrow">{{eyebrow}}</div>{{/if}}
    <h1 class="pb-title clamp-2">{{product_title}}</h1>
    {{#if product_subtitle}}<p class="pb-sub clamp-2">{{product_subtitle}}</p>{{/if}}
    <div class="pb-prices">
      {{#if original_price}}<s class="pb-orig">{{currency original_price currency_code}}</s>{{/if}}
      <span class="pb-sale">{{currency sale_price currency_code}}</span>
    </div>
    <div class="pb-actions">
      <span class="pb-cta">{{default cta_text "Shop now"}} <span aria-hidden="true">&rarr;</span></span>
      {{#if coupon_code}}<span class="pb-coupon">Code <b>{{coupon_code}}</b></span>{{/if}}
    </div>
    {{#if fine_print}}<div class="pb-fine">{{fine_print}}</div>{{/if}}
  </section>
  <section class="pb-visual">
    <div class="pb-ring" aria-hidden="true"></div>
    <div class="pb-frame">{{#if product_image_url}}<img src="{{product_image_url}}" alt="">{{/if}}</div>
    {{#if discount_badge}}<div class="pb-badge"><span>{{discount_badge}}</span></div>{{/if}}
  </section>
</div>
`;

const ECOMMERCE_PROMO_BANNER_CSS = `${BRAND_VARS}${imageBase(1200, 628)}
.pb{position:relative;width:100%;height:100%;display:flex;overflow:hidden;color:var(--tpl-text);background:linear-gradient(120deg,#ffffff 0%,#ffffff 46%,color-mix(in srgb,var(--tpl-accent) 14%,#ffffff) 100%)}
.pb-copy{position:relative;z-index:1;flex:0 0 610px;padding:56px 24px 52px 68px;display:flex;flex-direction:column;justify-content:center;gap:18px}
.pb-brand{font-size:22px;font-weight:800;letter-spacing:.04em;color:var(--tpl-primary)}
.pb-brand img{max-height:40px;max-width:200px;object-fit:contain}
.pb-eyebrow{font-size:18px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--tpl-accent)}
.pb-title{margin:0;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:56px;font-weight:800;line-height:1.05;letter-spacing:-.025em;color:var(--tpl-primary)}
.pb-sub{margin:0;font-size:22px;line-height:1.45;color:#475569}
.pb-prices{display:flex;align-items:baseline;gap:20px;margin-top:4px}
.pb-orig{font-size:28px;font-weight:600;color:#94a3b8;text-decoration-thickness:3px;text-decoration-color:#ef4444}
.pb-sale{font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:58px;font-weight:800;letter-spacing:-.02em;color:var(--tpl-accent)}
.pb-actions{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.pb-cta{padding:16px 30px;border-radius:14px;font-size:22px;font-weight:800;color:#ffffff;background:var(--tpl-primary);box-shadow:0 12px 28px color-mix(in srgb,var(--tpl-primary) 30%,transparent)}
.pb-coupon{padding:14px 22px;border:2px dashed var(--tpl-accent);border-radius:14px;font-size:20px;font-weight:600;color:var(--tpl-primary);background:color-mix(in srgb,var(--tpl-accent) 8%,#ffffff)}
.pb-coupon b{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.06em;color:var(--tpl-accent)}
.pb-fine{font-size:15px;color:#94a3b8}
.pb-visual{position:relative;flex:1;display:flex;align-items:center;justify-content:center}
.pb-ring{position:absolute;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--tpl-accent) 28%,transparent) 0,transparent 68%)}
.pb-frame{position:relative;width:440px;height:440px;border-radius:40px;overflow:hidden;background:linear-gradient(145deg,#f8fafc,#e2e8f0);box-shadow:0 30px 70px rgba(15,23,42,.18);transform:rotate(-4deg)}
.pb-frame img{width:100%;height:100%;object-fit:cover}
.pb-badge{position:absolute;top:58px;right:58px;width:150px;height:150px;display:flex;align-items:center;justify-content:center;border-radius:50%;text-align:center;color:#ffffff;background:var(--tpl-accent);box-shadow:0 16px 36px color-mix(in srgb,var(--tpl-accent) 45%,transparent);transform:rotate(10deg)}
.pb-badge span{padding:0 14px;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:30px;font-weight:800;line-height:1.05;text-transform:uppercase}
`;

/* ------------------------------------------------------------------ */
/* v1.1 (Batch 11): sample images and decorations                      */
/* ------------------------------------------------------------------ */
const SAMPLE_AVATAR_LENA = avatarSvg("LM", "#8b5cf6", "#06b6d4");
const SAMPLE_GUEST_DIEGO = avatarSvg("DA", "#f43f5e", "#f59e0b");

const SAMPLE_DASHBOARD_SCREENSHOT = svgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600">` +
    `<rect width="960" height="600" fill="#f8fafc"/>` +
    `<rect width="200" height="600" fill="#0f172a"/>` +
    `<rect x="28" y="32" width="120" height="20" rx="6" fill="#6366f1"/>` +
    `<rect x="28" y="92" width="140" height="12" rx="6" fill="#334155"/><rect x="28" y="124" width="110" height="12" rx="6" fill="#334155"/>` +
    `<rect x="28" y="156" width="130" height="12" rx="6" fill="#334155"/><rect x="28" y="188" width="100" height="12" rx="6" fill="#334155"/>` +
    `<rect x="232" y="32" width="300" height="24" rx="8" fill="#e2e8f0"/>` +
    `<rect x="232" y="84" width="220" height="110" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>` +
    `<rect x="472" y="84" width="220" height="110" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>` +
    `<rect x="712" y="84" width="220" height="110" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>` +
    `<rect x="252" y="108" width="90" height="12" rx="6" fill="#94a3b8"/><rect x="252" y="138" width="140" height="28" rx="8" fill="#0f172a"/>` +
    `<rect x="492" y="108" width="90" height="12" rx="6" fill="#94a3b8"/><rect x="492" y="138" width="120" height="28" rx="8" fill="#0f172a"/>` +
    `<rect x="732" y="108" width="90" height="12" rx="6" fill="#94a3b8"/><rect x="732" y="138" width="130" height="28" rx="8" fill="#0f172a"/>` +
    `<rect x="232" y="220" width="700" height="340" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>` +
    `<path d="M262 500 L350 440 L440 470 L530 380 L620 410 L710 320 L800 350 L900 260" fill="none" stroke="#6366f1" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="M262 500 L350 440 L440 470 L530 380 L620 410 L710 320 L800 350 L900 260 L900 530 L262 530 Z" fill="#6366f1" opacity=".12"/>` +
    `</svg>`
);

/** Deterministic decorative waveform bars for the podcast card (no data needed). */
function waveformSvg(): string {
  const bars: string[] = [];
  const count = 64;
  for (let index = 0; index < count; index++) {
    const t = index / (count - 1);
    const envelope = 0.35 + 0.65 * Math.sin(Math.PI * t);
    const wobble = 0.55 + 0.45 * Math.abs(Math.sin(index * 1.7) * Math.cos(index * 0.61));
    const height = Math.max(8, Math.round(120 * envelope * wobble));
    const x = index * 14;
    bars.push(`<rect x="${x}" y="${(140 - height) / 2}" width="8" height="${height}" rx="4"/>`);
  }
  return `<svg class="pc-wave" viewBox="0 0 ${count * 14 - 6} 140" preserveAspectRatio="none" aria-hidden="true">${bars.join("")}</svg>`;
}

const CHECK_ICON_SVG =
  '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* ------------------------------------------------------------------ */
/* og-blog-light (v1.1)                                                */
/* ------------------------------------------------------------------ */
const OG_BLOG_LIGHT_HTML = `${fontLinks("family=Playfair+Display:wght@600;700;800&family=Inter:wght@400;500;600;700")}<div class="ogl">
  <div class="ogl-bar" aria-hidden="true"></div>
  <div class="ogl-grid" aria-hidden="true"></div>
  <header class="ogl-top">
    <span class="ogl-cat">{{default category "Insights"}}</span>
    {{#if issue_label}}<span class="ogl-issue">{{issue_label}}</span>{{/if}}
    <span class="ogl-domain">{{#if logo_url}}<img src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img src="{{brand.logo_url}}" alt="">{{/if}}{{/if}}<span>{{default domain brand.name}}</span></span>
  </header>
  <main class="ogl-body">
    <h1 class="ogl-title clamp-3">{{title}}</h1>
    {{#if excerpt}}<p class="ogl-excerpt clamp-2">{{excerpt}}</p>{{/if}}
  </main>
  <footer class="ogl-foot">
    <div class="ogl-avatar">{{#if author_avatar_url}}<img src="{{author_avatar_url}}" alt="">{{else}}${PERSON_ICON_SVG}{{/if}}</div>
    <div class="ogl-author">
      <div class="ogl-name">{{author_name}}</div>
      {{#if author_role}}<div class="ogl-role">{{author_role}}</div>{{/if}}
    </div>
    <div class="ogl-meta">{{#if published_at}}<span>{{date published_at "medium"}}</span>{{/if}}{{#if read_time}}<span class="ogl-dot"></span><span>{{read_time}}</span>{{/if}}</div>
  </footer>
</div>
`;
const OG_BLOG_LIGHT_CSS = `${BRAND_VARS}${imageBase(1200, 630)}
.ogl{position:relative;width:100%;height:100%;padding:56px 72px 52px 96px;display:flex;flex-direction:column;overflow:hidden;color:var(--tpl-text);background:#fbfaf7}
.ogl-bar{position:absolute;top:0;left:0;bottom:0;width:20px;background:var(--tpl-accent)}
.ogl-grid{position:absolute;inset:0;background-image:linear-gradient(90deg,rgba(15,23,42,.045) 1px,transparent 1px);background-size:120px 100%;background-position:96px 0}
.ogl-top,.ogl-body,.ogl-foot{position:relative}
.ogl-top{display:flex;align-items:center;gap:18px;padding-bottom:22px;border-bottom:3px solid var(--tpl-text)}
.ogl-cat{font-size:20px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--tpl-accent)}
.ogl-issue{font-size:18px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#64748b}
.ogl-domain{margin-left:auto;display:flex;align-items:center;gap:12px;font-size:20px;font-weight:600;color:#334155}
.ogl-domain img{height:30px;width:auto;max-width:140px;object-fit:contain}
.ogl-body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:20px;padding:24px 0}
.ogl-title{margin:0;max-width:1000px;font-family:"Playfair Display",Georgia,"Times New Roman",serif;font-size:64px;font-weight:800;line-height:1.06;letter-spacing:-.02em;color:var(--tpl-primary)}
.ogl-excerpt{margin:0;max-width:900px;font-size:25px;line-height:1.45;color:#475569}
.ogl-foot{display:flex;align-items:center;gap:18px;padding-top:22px;border-top:1px solid #e2e8f0}
.ogl-avatar{width:64px;height:64px;flex:0 0 64px;border-radius:50%;overflow:hidden;color:#94a3b8;background:#f1f5f9;border:3px solid #ffffff;box-shadow:0 4px 14px rgba(15,23,42,.12)}
.ogl-avatar img{width:100%;height:100%;object-fit:cover}
.ogl-name{font-size:23px;font-weight:700;color:var(--tpl-primary)}
.ogl-role{margin-top:2px;font-size:18px;color:#64748b}
.ogl-meta{margin-left:auto;display:flex;align-items:center;gap:12px;font-size:19px;font-weight:500;color:#64748b}
.ogl-dot{width:6px;height:6px;border-radius:50%;background:var(--tpl-accent)}
`;

/* ------------------------------------------------------------------ */
/* og-product-launch (v1.1)                                            */
/* ------------------------------------------------------------------ */
const OG_PRODUCT_LAUNCH_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700")}<div class="opl">
  <div class="opl-glow" aria-hidden="true"></div>
  <section class="opl-copy">
    <div class="opl-top">
      <span class="opl-brand">{{#if logo_url}}<img src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img src="{{brand.logo_url}}" alt="">{{else}}<span>{{default product_name brand.name}}</span>{{/if}}{{/if}}</span>
      <span class="opl-badge">{{default badge "New"}}</span>
    </div>
    <h1 class="opl-title clamp-3">{{headline}}</h1>
    {{#if features}}<ul class="opl-features">{{#each features}}<li><span class="opl-check">${CHECK_ICON_SVG}</span><span class="clamp-2">{{this}}</span></li>{{/each}}</ul>{{/if}}
    {{#if cta_text}}<div class="opl-cta">{{cta_text}} <span aria-hidden="true">&rarr;</span></div>{{/if}}
  </section>
  <section class="opl-visual">
    <div class="opl-frame">
      <div class="opl-chrome"><span></span><span></span><span></span>{{#if url_label}}<em>{{url_label}}</em>{{/if}}</div>
      <div class="opl-shot">{{#if screenshot_url}}<img src="{{screenshot_url}}" alt="">{{/if}}</div>
    </div>
  </section>
</div>
`;
const OG_PRODUCT_LAUNCH_CSS = `${BRAND_VARS}${imageBase(1200, 630)}
.opl{position:relative;width:100%;height:100%;display:flex;overflow:hidden;color:#ffffff;background:linear-gradient(135deg,var(--tpl-primary) 0%,color-mix(in srgb,var(--tpl-primary) 70%,#000000) 100%)}
.opl-glow{position:absolute;right:-160px;top:-120px;width:760px;height:760px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--tpl-accent) 65%,transparent) 0,transparent 66%)}
.opl-copy{position:relative;z-index:1;flex:0 0 600px;padding:52px 24px 48px 64px;display:flex;flex-direction:column;justify-content:center;gap:22px}
.opl-top{display:flex;align-items:center;gap:16px}
.opl-brand{font-size:22px;font-weight:800;letter-spacing:.02em}
.opl-brand img{max-height:36px;max-width:180px;object-fit:contain}
.opl-badge{padding:8px 18px;border-radius:999px;font-size:17px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--tpl-primary);background:#ffffff}
.opl-title{margin:0;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:46px;font-weight:800;line-height:1.06;letter-spacing:-.025em}
.opl-features{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px}
.opl-features li{display:flex;align-items:flex-start;gap:14px;font-size:22px;font-weight:500;line-height:1.35;color:#e2e8f0}
.opl-check{flex:0 0 30px;width:30px;height:30px;padding:5px;border-radius:50%;color:#ffffff;background:var(--tpl-accent)}
.opl-cta{align-self:flex-start;padding:14px 26px;border-radius:14px;font-size:21px;font-weight:800;color:var(--tpl-primary);background:#ffffff}
.opl-visual{position:relative;flex:1;display:flex;align-items:center}
.opl-frame{position:absolute;left:16px;top:96px;width:680px;border-radius:22px;overflow:hidden;background:#ffffff;box-shadow:0 40px 90px rgba(2,6,23,.45);transform:rotate(-6deg)}
.opl-chrome{display:flex;align-items:center;gap:9px;height:42px;padding:0 18px;background:#e2e8f0}
.opl-chrome span{width:13px;height:13px;border-radius:50%;background:#94a3b8}
.opl-chrome span:first-child{background:#f87171}
.opl-chrome span:nth-child(2){background:#fbbf24}
.opl-chrome span:nth-child(3){background:#34d399}
.opl-chrome em{margin-left:16px;padding:5px 14px;border-radius:8px;font-size:14px;font-style:normal;color:#475569;background:#ffffff}
.opl-shot{height:438px;background:linear-gradient(145deg,#f8fafc,#e2e8f0)}
.opl-shot img{width:100%;height:100%;object-fit:cover;object-position:left top}
`;

/* ------------------------------------------------------------------ */
/* podcast-episode-card (v1.1)                                         */
/* ------------------------------------------------------------------ */
const PODCAST_EPISODE_CARD_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700")}<div class="pc">
  <div class="pc-ring pc-ring-a" aria-hidden="true"></div>
  <div class="pc-ring pc-ring-b" aria-hidden="true"></div>
  <header class="pc-top">
    <span class="pc-ep">{{default episode_label "Episode"}} {{episode_number}}</span>
    <span class="pc-show">{{#if logo_url}}<img src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img src="{{brand.logo_url}}" alt="">{{/if}}{{/if}}<span>{{default show_name brand.name}}</span></span>
  </header>
  <section class="pc-guest">
    <div class="pc-photo">{{#if guest_photo_url}}<img src="{{guest_photo_url}}" alt="">{{else}}${PERSON_ICON_SVG}{{/if}}</div>
    <div class="pc-who">
      <div class="pc-with">{{default guest_prefix "With"}}</div>
      <div class="pc-name">{{guest_name}}</div>
      {{#if guest_title}}<div class="pc-role clamp-2">{{guest_title}}</div>{{/if}}
    </div>
  </section>
  <h1 class="pc-title clamp-3">{{episode_title}}</h1>
  <div class="pc-wave-wrap">${waveformSvg()}</div>
  <footer class="pc-foot">
    {{#if duration}}<span class="pc-duration">{{duration}}</span>{{/if}}
    {{#if listen_text}}<span class="pc-listen">{{listen_text}}</span>{{/if}}
  </footer>
</div>
`;
const PODCAST_EPISODE_CARD_CSS = `${BRAND_VARS}${imageBase(1080, 1080)}
.pc{position:relative;width:100%;height:100%;padding:76px 80px 72px;display:flex;flex-direction:column;gap:40px;overflow:hidden;color:#ffffff;background:radial-gradient(circle at 85% 10%,color-mix(in srgb,var(--tpl-accent) 70%,transparent) 0,transparent 45%),linear-gradient(160deg,color-mix(in srgb,var(--tpl-primary) 85%,#000000) 0%,var(--tpl-primary) 100%)}
.pc-ring{position:absolute;border-radius:50%;border:2px solid rgba(255,255,255,.08)}
.pc-ring-a{right:-220px;top:-220px;width:640px;height:640px}
.pc-ring-b{right:-120px;top:-120px;width:440px;height:440px}
.pc-top,.pc-guest,.pc-title,.pc-wave-wrap,.pc-foot{position:relative}
.pc-top{display:flex;justify-content:space-between;align-items:center;gap:20px}
.pc-ep{padding:12px 26px;border-radius:999px;font-size:26px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--tpl-primary);background:#ffffff}
.pc-show{display:flex;align-items:center;gap:14px;font-size:26px;font-weight:700;color:#e2e8f0}
.pc-show img{max-height:52px;max-width:200px;object-fit:contain}
.pc-guest{display:flex;align-items:center;gap:36px}
.pc-photo{width:240px;height:240px;flex:0 0 240px;border-radius:50%;overflow:hidden;color:#94a3b8;background:#1e293b;border:10px solid color-mix(in srgb,var(--tpl-accent) 85%,#ffffff);box-shadow:0 24px 60px rgba(2,6,23,.45)}
.pc-photo img{width:100%;height:100%;object-fit:cover}
.pc-who{min-width:0}
.pc-with{font-size:24px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:color-mix(in srgb,var(--tpl-accent) 60%,#ffffff)}
.pc-name{margin-top:6px;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:52px;font-weight:800;line-height:1.08;letter-spacing:-.02em}
.pc-role{margin-top:10px;font-size:28px;line-height:1.35;color:#cbd5e1}
.pc-title{margin:0;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:62px;font-weight:800;line-height:1.1;letter-spacing:-.025em}
.pc-wave-wrap{flex:1;min-height:0;display:flex;align-items:center}
.pc-wave{display:block;width:100%;height:140px;fill:color-mix(in srgb,var(--tpl-accent) 75%,#ffffff);opacity:.9}
.pc-foot{display:flex;justify-content:space-between;align-items:center;gap:20px;font-size:26px;font-weight:600;color:#e2e8f0}
.pc-duration{padding:10px 22px;border:2px solid rgba(255,255,255,.3);border-radius:999px}
.pc-listen{margin-left:auto;text-align:right}
`;

/* ------------------------------------------------------------------ */
/* badge-milestone (v1.1)                                              */
/* ------------------------------------------------------------------ */
const BADGE_MILESTONE_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700")}<div class="bm">
  <div class="bm-burst" aria-hidden="true"></div>
  <div class="bm-confetti" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
  <header class="bm-top">
    <span class="bm-brand">{{#if logo_url}}<img src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img src="{{brand.logo_url}}" alt="">{{else}}<span>{{default company_name brand.name}}</span>{{/if}}{{/if}}</span>
    <span class="bm-kicker">{{default kicker "Milestone unlocked"}}</span>
  </header>
  <main class="bm-main">
    <div class="bm-value">{{metric_value}}</div>
    <div class="bm-label">{{metric_label}}</div>
    {{#if subtitle}}<p class="bm-sub clamp-2">{{subtitle}}</p>{{/if}}
  </main>
  <footer class="bm-foot">
    {{#if delta}}<span class="bm-delta">&#9650; {{delta}}</span>{{/if}}
    {{#if achieved_at}}<span class="bm-date">{{date achieved_at "long"}}</span>{{/if}}
    {{#if thanks_text}}<span class="bm-thanks">{{thanks_text}}</span>{{/if}}
  </footer>
</div>
`;
const BADGE_MILESTONE_CSS = `${BRAND_VARS}${imageBase(1200, 675)}
.bm{position:relative;width:100%;height:100%;padding:56px 72px 56px;display:flex;flex-direction:column;overflow:hidden;color:var(--tpl-text);background:linear-gradient(150deg,#ffffff 0%,color-mix(in srgb,var(--tpl-accent) 10%,#ffffff) 100%)}
.bm-burst{position:absolute;left:50%;top:52%;width:900px;height:900px;transform:translate(-50%,-50%);border-radius:50%;background:repeating-conic-gradient(color-mix(in srgb,var(--tpl-accent) 9%,transparent) 0deg 8deg,transparent 8deg 20deg);-webkit-mask-image:radial-gradient(circle,#000 30%,transparent 70%);mask-image:radial-gradient(circle,#000 30%,transparent 70%)}
.bm-confetti i{position:absolute;display:block;width:16px;height:34px;border-radius:4px;background:var(--tpl-accent);opacity:.8}
.bm-confetti i:nth-child(1){left:9%;top:22%;transform:rotate(25deg)}
.bm-confetti i:nth-child(2){left:16%;top:70%;transform:rotate(-35deg);background:#f59e0b}
.bm-confetti i:nth-child(3){left:24%;top:12%;transform:rotate(-10deg);background:#ec4899;width:12px;height:12px;border-radius:50%}
.bm-confetti i:nth-child(4){left:78%;top:18%;transform:rotate(40deg);background:#10b981}
.bm-confetti i:nth-child(5){left:88%;top:58%;transform:rotate(-20deg)}
.bm-confetti i:nth-child(6){left:70%;top:80%;transform:rotate(15deg);background:#f59e0b;width:12px;height:12px;border-radius:50%}
.bm-confetti i:nth-child(7){left:6%;top:48%;transform:rotate(70deg);background:#10b981}
.bm-confetti i:nth-child(8){left:92%;top:32%;transform:rotate(-60deg);background:#ec4899}
.bm-confetti i:nth-child(9){left:33%;top:86%;transform:rotate(30deg);background:var(--tpl-primary);opacity:.35}
.bm-confetti i:nth-child(10){left:62%;top:8%;transform:rotate(-45deg);background:var(--tpl-primary);opacity:.35}
.bm-top,.bm-main,.bm-foot{position:relative}
.bm-top{display:flex;justify-content:space-between;align-items:center;gap:20px}
.bm-brand{font-size:24px;font-weight:800;color:var(--tpl-primary)}
.bm-brand img{max-height:44px;max-width:220px;object-fit:contain}
.bm-kicker{padding:10px 22px;border-radius:999px;font-size:18px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#ffffff;background:var(--tpl-primary)}
.bm-main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.bm-value{font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:176px;font-weight:800;line-height:.95;letter-spacing:-.045em;background:linear-gradient(135deg,var(--tpl-primary) 0%,var(--tpl-accent) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;white-space:nowrap}
.bm-label{margin-top:26px;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:42px;font-weight:800;letter-spacing:-.01em;color:var(--tpl-primary)}
.bm-sub{margin:14px 0 0;max-width:820px;font-size:24px;line-height:1.4;color:#475569}
.bm-foot{display:flex;justify-content:center;align-items:center;gap:18px;font-size:22px;font-weight:600;color:#475569}
.bm-delta{padding:10px 20px;border-radius:999px;font-weight:800;color:#047857;background:#d1fae5}
.bm-date{padding:10px 20px;border-radius:999px;background:#ffffff;border:2px solid #e2e8f0}
.bm-thanks{color:var(--tpl-primary);font-weight:700}
`;
/* ------------------------------------------------------------------ */
/* Registry export                                                     */
/* ------------------------------------------------------------------ */

export const SOCIAL_IMAGE_TEMPLATE_SPECS: readonly BuiltinTemplateSpec[] = [
  {
    slug: "og-blog-dark",
    name: "Blog OG Image (Dark)",
    description:
      "1200x630 Open Graph card with a sleek dark gradient, category pill, bold headline, excerpt, author avatar, publish date, read time and domain badge.",
    category: "blog",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 630,
    page_format: "a4",
    landscape: false,
    html: OG_BLOG_DARK_HTML,
    css: OG_BLOG_DARK_CSS,
    sample_data: {
      category: "Engineering",
      domain: "renderstamp.com/blog",
      logo_url: "",
      title: "How we render 10,000 branded PDFs a day on the edge",
      excerpt: "A practical look at headless Chromium, content-hash caching and fair per-document pricing.",
      author_name: "Maya Rodriguez",
      author_avatar_url: SAMPLE_AVATAR_MAYA,
      published_at: "2026-12-10",
      read_time: "6 min read"
    },
    field_hints: {
      category: { title: "Category" },
      domain: { title: "Domain badge", description: "Falls back to the Brand Kit name when empty." },
      title: { title: "Headline", description: "Up to 3 lines are shown." },
      excerpt: { title: "Excerpt", description: "Up to 2 lines are shown." },
      author_avatar_url: { title: "Author avatar URL" },
      published_at: { title: "Publish date" },
      read_time: { title: "Read time" }
    }
  },
  {
    slug: "social-quote-square",
    name: "Testimonial Quote (Square)",
    description:
      "1080x1080 high-contrast testimonial graphic with a quotation mark accent, 0-5 star rating, quote body and author headshot, role and company.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: SOCIAL_QUOTE_SQUARE_HTML,
    css: SOCIAL_QUOTE_SQUARE_CSS,
    sample_data: {
      quote:
        "We replaced three PDF tools with one API call. Our invoices, certificates and social cards now ship on-brand in milliseconds.",
      rating: 5,
      author_name: "Sarah Kim",
      author_role: "Head of Operations",
      author_company: "Lumen Analytics",
      author_photo_url: SAMPLE_AVATAR_SARAH,
      logo_url: ""
    },
    field_hints: {
      quote: { title: "Quote", widget: "textarea", description: "Up to 7 lines are shown." },
      rating: { title: "Star rating", minimum: 0, maximum: 5 },
      author_photo_url: { title: "Author photo URL" },
      author_role: { title: "Role" },
      author_company: { title: "Company" }
    }
  },
  {
    slug: "social-carousel-slide",
    name: "Carousel Slide (LinkedIn / Instagram)",
    description:
      "1080x1350 carousel slide with slide counter, badge, hook headline, body text, numbered point cards, optional image, creator footer, swipe hint and progress bar.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1350,
    page_format: "a4",
    landscape: false,
    html: SOCIAL_CAROUSEL_SLIDE_HTML,
    css: SOCIAL_CAROUSEL_SLIDE_CSS,
    sample_data: {
      slide_number: 2,
      total_slides: 6,
      is_last_slide: false,
      badge: "Playbook",
      headline: "3 ways to automate your document workflow",
      body: "Stop copy-pasting into templates. Generate every invoice, certificate and report straight from your data.",
      points: [
        "Trigger renders from Stripe, Sheets or your CRM",
        "Apply your Brand Kit to every document automatically",
        "Let AI agents create PDFs through MCP"
      ],
      image_url: "",
      author_name: "Alex Chen",
      author_handle: "@alexbuilds",
      author_avatar_url: SAMPLE_AVATAR_ALEX,
      logo_url: "",
      swipe_label: "Swipe"
    },
    field_hints: {
      slide_number: { title: "Slide number", minimum: 1, maximum: 10 },
      total_slides: { title: "Total slides", minimum: 1, maximum: 10 },
      is_last_slide: { title: "Last slide", description: "Hides the swipe hint." },
      badge: { title: "Badge" },
      headline: { title: "Headline" },
      body: { title: "Body", widget: "textarea" },
      points: { title: "Key points", maxItems: 6 },
      image_url: { title: "Image URL", widget: "image_url", format: "uri" },
      author_handle: { title: "Handle" },
      author_avatar_url: { title: "Author avatar URL" }
    }
  },
  {
    slug: "ecommerce-promo-banner",
    name: "E-commerce Promo Banner",
    description:
      "1200x628 sale banner with product photo frame, discount badge, product title, crossed-out original price, bold sale price, call to action and coupon code pill.",
    category: "ecommerce",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 628,
    page_format: "a4",
    landscape: false,
    html: ECOMMERCE_PROMO_BANNER_HTML,
    css: ECOMMERCE_PROMO_BANNER_CSS,
    sample_data: {
      logo_url: "",
      eyebrow: "Winter Sale",
      product_title: "Aurora Wireless Headphones",
      product_subtitle: "Adaptive noise cancelling, 40-hour battery and studio-grade sound.",
      currency_code: "USD",
      original_price: 249,
      sale_price: 174,
      discount_badge: "30% off",
      coupon_code: "WINTER30",
      cta_text: "Shop now",
      fine_print: "Offer ends December 31. While stocks last.",
      product_image_url: SAMPLE_PRODUCT_HEADPHONES
    },
    field_hints: {
      eyebrow: { title: "Eyebrow text" },
      product_title: { title: "Product title" },
      product_subtitle: { title: "Product subtitle" },
      currency_code: { title: "Currency code", description: "ISO 4217 code such as USD, EUR, GBP or INR." },
      original_price: { title: "Original price", description: "Shown crossed out. Leave empty to hide." },
      sale_price: { title: "Sale price" },
      discount_badge: { title: "Discount badge" },
      coupon_code: { title: "Coupon code" },
      cta_text: { title: "Call to action", widget: "text" },
      fine_print: { title: "Fine print", widget: "textarea" },
      product_image_url: { title: "Product image URL" }
    }
  },
  {
    slug: "og-blog-light",
    name: "Blog OG Image (Light)",
    description:
      "1200x630 editorial Open Graph card on a light Swiss grid with a bold accent bar, serif headline, sans excerpt, category and issue labels, and an author footer with publish date and read time.",
    category: "blog",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 630,
    page_format: "a4",
    landscape: false,
    html: OG_BLOG_LIGHT_HTML,
    css: OG_BLOG_LIGHT_CSS,
    sample_data: {
      category: "Product notes",
      issue_label: "No. 042",
      domain: "renderstamp.com/blog",
      logo_url: "",
      title: "Designing documents that survive every printer and screen",
      excerpt: "Typography, page breaks and color profiles: the small decisions that make generated PDFs feel hand-made.",
      author_name: "Lena Moretti",
      author_role: "Design Lead",
      author_avatar_url: SAMPLE_AVATAR_LENA,
      published_at: "2026-12-11",
      read_time: "8 min read"
    },
    field_hints: {
      category: { title: "Category" },
      issue_label: { title: "Issue label", description: "Optional, e.g. No. 042 or Vol. 3." },
      domain: { title: "Domain badge", description: "Falls back to the Brand Kit name when empty." },
      title: { title: "Headline", description: "Up to 3 lines are shown." },
      excerpt: { title: "Excerpt", description: "Up to 2 lines are shown." },
      author_role: { title: "Author role" },
      author_avatar_url: { title: "Author avatar URL" },
      published_at: { title: "Publish date" },
      read_time: { title: "Read time" }
    }
  },
  {
    slug: "og-product-launch",
    name: "Product Launch OG Image",
    description:
      "1200x630 split launch card: brand and NEW badge, bold headline and three checkmark benefits on the left, a tilted browser-frame product screenshot on the right.",
    category: "marketing",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 630,
    page_format: "a4",
    landscape: false,
    html: OG_PRODUCT_LAUNCH_HTML,
    css: OG_PRODUCT_LAUNCH_CSS,
    sample_data: {
      product_name: "RenderStamp",
      logo_url: "",
      badge: "New",
      headline: "Brand Kits 2.0: every document on-brand",
      features: [
        "Logo, colors and fonts applied to every render",
        "Multiple kits for agencies and sub-brands",
        "Works across API, forms and AI agents"
      ],
      cta_text: "Try it free",
      url_label: "app.renderstamp.com",
      screenshot_url: SAMPLE_DASHBOARD_SCREENSHOT
    },
    field_hints: {
      product_name: { title: "Product name", description: "Shown when no logo is set. Falls back to the Brand Kit name." },
      badge: { title: "Badge", description: "For example New, Beta or v2.0." },
      headline: { title: "Headline", description: "Up to 3 lines are shown." },
      features: { title: "Benefits", maxItems: 3 },
      cta_text: { title: "Call to action", widget: "text" },
      url_label: { title: "Browser address label" },
      screenshot_url: { title: "Screenshot URL", description: "A 16:10 product screenshot works best." }
    }
  },
  {
    slug: "podcast-episode-card",
    name: "Podcast Episode Card",
    description:
      "1080x1080 podcast promo with an episode badge, show name, circular guest photo with name and title, episode title, decorative waveform, duration and where-to-listen line.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: PODCAST_EPISODE_CARD_HTML,
    css: PODCAST_EPISODE_CARD_CSS,
    sample_data: {
      show_name: "Shipping Fast",
      logo_url: "",
      episode_label: "Episode",
      episode_number: "87",
      guest_prefix: "With",
      guest_name: "Diego Alvarez",
      guest_title: "Founder of Tidewater, ex-Stripe payments lead",
      guest_photo_url: SAMPLE_GUEST_DIEGO,
      episode_title: "Pricing an API product without leaving money on the table",
      duration: "52 min",
      listen_text: "Listen on Spotify, Apple Podcasts and YouTube"
    },
    field_hints: {
      show_name: { title: "Show name", description: "Falls back to the Brand Kit name when empty." },
      episode_label: { title: "Episode label", description: "For example Episode, EP or Folge." },
      episode_number: { title: "Episode number" },
      guest_prefix: { title: "Guest prefix", description: "Text above the guest name, e.g. With or Featuring." },
      guest_name: { title: "Guest name" },
      guest_title: { title: "Guest title" },
      guest_photo_url: { title: "Guest photo URL" },
      episode_title: { title: "Episode title", description: "Up to 3 lines are shown." },
      duration: { title: "Duration" },
      listen_text: { title: "Where to listen", widget: "text" }
    }
  },
  {
    slug: "badge-milestone",
    name: "Milestone Badge",
    description:
      "1200x675 celebration card with a huge gradient hero metric, label, subtitle, growth delta chip, date, brand logo and confetti accents for social announcements.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 675,
    page_format: "a4",
    landscape: false,
    html: BADGE_MILESTONE_HTML,
    css: BADGE_MILESTONE_CSS,
    sample_data: {
      company_name: "RenderStamp",
      logo_url: "",
      kicker: "Milestone unlocked",
      metric_value: "10,000",
      metric_label: "teams rendering with us",
      subtitle: "Thank you to every builder, agency and AI agent who shipped documents with us this year.",
      delta: "148% YoY",
      achieved_at: "2026-12-14",
      thanks_text: ""
    },
    field_hints: {
      company_name: { title: "Company name", description: "Shown when no logo is set. Falls back to the Brand Kit name." },
      kicker: { title: "Kicker" },
      metric_value: { title: "Metric value", description: "Pre-formatted, e.g. 10,000 or $1M." },
      metric_label: { title: "Metric label" },
      subtitle: { title: "Subtitle", widget: "textarea" },
      delta: { title: "Growth chip", description: "Optional, e.g. 148% YoY." },
      achieved_at: { title: "Date" },
      thanks_text: { title: "Footer text", widget: "text" }
    }
  }
];
