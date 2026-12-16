/**
 * 8 additional hand-crafted flagship templates (bringing the built-in catalog to
 * 24 production-grade designs with zero placeholder stubs).
 */
import type { BuiltinTemplateSpec } from "./index.js";

/* ------------------------------------------------------------------ */
/* 1. Stripe-style B2B SaaS Invoice (PDF, A4)                         */
/* ------------------------------------------------------------------ */

const STRIPE_INVOICE_HTML = `<article class="inv">
  <header class="inv-head">
    <div class="inv-brand">
      {{#if logo_url}}<img class="inv-logo" src="{{logo_url}}" alt="{{issuer_name}}">{{else}}{{#if brand.has_logo}}<img class="inv-logo" src="{{brand.logo_url}}" alt="{{issuer_name}}">{{/if}}{{/if}}
      <div>
        <p class="inv-kicker">Invoice</p>
        <h1>{{default issuer_name brand.name}}</h1>
        <p class="inv-sub">{{issuer_address}}</p>
      </div>
    </div>
    <dl class="inv-meta">
      <div><dt>Invoice number</dt><dd class="mono">{{invoice_number}}</dd></div>
      <div><dt>Date of issue</dt><dd>{{date issue_date "long"}}</dd></div>
      <div><dt>Date due</dt><dd>{{date due_date "long"}}</dd></div>
      <div><dt>Status</dt><dd><span class="inv-pill">{{status}}</span></dd></div>
    </dl>
  </header>

  <section class="inv-parties">
    <div>
      <p class="inv-label">From</p>
      <p class="inv-strong">{{default issuer_name brand.name}}</p>
      <p>{{issuer_email}}</p>
      {{#if issuer_tax_id}}<p class="inv-muted">Tax ID: {{issuer_tax_id}}</p>{{/if}}
    </div>
    <div>
      <p class="inv-label">Bill to</p>
      <p class="inv-strong">{{customer.name}}</p>
      {{#if customer.company}}<p>{{customer.company}}</p>{{/if}}
      <p>{{customer.email}}</p>
      {{#if customer.address}}<p class="inv-muted">{{customer.address}}</p>{{/if}}
    </div>
    <div class="inv-qr-box">
      {{#if payment_url}}{{qr payment_url size=76 margin=1}}{{/if}}
      <span>Scan to pay online</span>
    </div>
  </section>

  <section class="inv-total-banner">
    <p>{{currency amount_due currency_code}} due {{date due_date "medium"}}</p>
  </section>

  <table class="inv-table">
    <thead>
      <tr>
        <th>Description</th>
        <th class="num">Qty</th>
        <th class="num">Unit price</th>
        <th class="num">Amount</th>
      </tr>
    </thead>
    <tbody>
      {{#each items}}
      <tr>
        <td>
          <strong>{{description}}</strong>
          {{#if period}}<span class="inv-period">{{period}}</span>{{/if}}
        </td>
        <td class="num mono">{{quantity}}</td>
        <td class="num mono">{{currency unit_price ../currency_code}}</td>
        <td class="num mono">{{currency amount ../currency_code}}</td>
      </tr>
      {{/each}}
    </tbody>
  </table>

  <div class="inv-summary">
    <dl>
      <div><dt>Subtotal</dt><dd class="mono">{{currency subtotal currency_code}}</dd></div>
      {{#if tax}}<div><dt>{{default tax_label "Tax"}}</dt><dd class="mono">{{currency tax currency_code}}</dd></div>{{/if}}
      <div class="inv-summary-total"><dt>Amount due</dt><dd class="mono">{{currency amount_due currency_code}}</dd></div>
    </dl>
  </div>

  <footer class="inv-foot">
    <p>{{notes}}</p>
    <p>{{default footer_text brand.footer_text}}</p>
  </footer>
</article>`;

const STRIPE_INVOICE_CSS = `@page { size: A4; margin: 16mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: {{brand.font_stack}}; color: {{brand.text_color}}; font-size: 12.5px; line-height: 1.5; }
.mono { font-family: "JetBrains Mono", ui-monospace, monospace; font-variant-numeric: tabular-nums; }
.inv-head { display: flex; justify-content: space-between; gap: 24px; padding-bottom: 20px; border-bottom: 1px solid #e4e4e7; }
.inv-brand { display: flex; gap: 14px; align-items: flex-start; }
.inv-logo { max-height: 40px; max-width: 120px; object-fit: contain; }
.inv-kicker { margin: 0 0 2px; font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: {{brand.accent_color}}; }
h1 { margin: 0; font-size: 20px; font-weight: 700; color: {{brand.primary_color}}; letter-spacing: -0.02em; }
.inv-sub { margin: 4px 0 0; color: #71717a; font-size: 11.5px; white-space: pre-line; }
.inv-meta { margin: 0; display: grid; grid-template-columns: auto auto; gap: 6px 18px; text-align: right; }
.inv-meta dt { color: #71717a; font-size: 11px; }
.inv-meta dd { margin: 0; font-weight: 600; color: #18181b; }
.inv-pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; text-transform: uppercase; background: #f4f4f5; color: {{brand.primary_color}}; border: 1px solid #e4e4e7; }
.inv-parties { display: grid; grid-template-columns: 1fr 1fr auto; gap: 20px; margin: 22px 0; align-items: start; }
.inv-parties p { margin: 0 0 2px; }
.inv-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #71717a; margin-bottom: 6px !important; }
.inv-strong { font-weight: 600; color: #18181b; }
.inv-muted { color: #71717a; white-space: pre-line; }
.inv-qr-box { text-align: center; padding: 8px; border: 1px solid #e4e4e7; border-radius: 8px; background: #fafafa; }
.inv-qr-box span { display: block; margin-top: 4px; font-size: 9.5px; color: #71717a; }
.inv-total-banner { margin: 16px 0 20px; padding: 14px 18px; border-left: 3px solid {{brand.accent_color}}; background: #fafaf9; }
.inv-total-banner p { margin: 0; font-size: 18px; font-weight: 700; color: {{brand.primary_color}}; letter-spacing: -0.02em; }
.inv-table { width: 100%; border-collapse: collapse; margin-top: 8px; }
.inv-table th { padding: 8px 6px; border-bottom: 1px solid #18181b; text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: #71717a; }
.inv-table td { padding: 11px 6px; border-bottom: 1px solid #e4e4e7; vertical-align: top; }
.inv-period { display: block; font-size: 11px; color: #71717a; margin-top: 2px; }
.num { text-align: right !important; }
.inv-summary { display: flex; justify-content: flex-end; margin-top: 18px; }
.inv-summary dl { width: 260px; margin: 0; }
.inv-summary div { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f4f4f5; }
.inv-summary dt { color: #52525b; }
.inv-summary dd { margin: 0; font-weight: 600; }
.inv-summary-total { border-top: 1.5px solid #18181b; border-bottom: 0 !important; padding-top: 10px !important; font-size: 14px; color: {{brand.primary_color}}; }
.inv-foot { margin-top: 36px; padding-top: 14px; border-top: 1px solid #e4e4e7; color: #71717a; font-size: 11px; display: flex; justify-content: space-between; gap: 16px; }
.inv-foot p { margin: 0; }`;

/* ------------------------------------------------------------------ */
/* 2. Shipping Label & Barcode (PDF, 4x6 in thermal label)            */
/* ------------------------------------------------------------------ */

const SHIPPING_LABEL_HTML = `<main class="lbl">
  <header class="lbl-top">
    <div class="lbl-class">{{service_code}}</div>
    <div class="lbl-carrier">
      <strong>{{carrier_name}}</strong>
      <span>{{service_name}}</span>
    </div>
    <div class="lbl-weight mono">{{weight}}</div>
  </header>

  <section class="lbl-from">
    <p class="lbl-cap">FROM</p>
    <p><strong>{{from.name}}</strong> · {{from.street}} · {{from.city_state_zip}}</p>
  </section>

  <section class="lbl-to">
    <p class="lbl-cap">SHIP TO</p>
    <p class="lbl-to-name">{{to.name}}</p>
    {{#if to.company}}<p>{{to.company}}</p>{{/if}}
    <p>{{to.street}}</p>
    <p class="lbl-to-city">{{to.city_state_zip}}</p>
    {{#if to.country}}<p>{{to.country}}</p>{{/if}}
  </section>

  <section class="lbl-route">
    <div><span class="lbl-cap">ROUTE</span><strong class="mono">{{route_code}}</strong></div>
    <div><span class="lbl-cap">ORDER</span><strong class="mono">{{order_id}}</strong></div>
    <div class="lbl-qr">{{qr tracking_url size=64 margin=1}}</div>
  </section>

  <section class="lbl-barcode">
    <div class="lbl-bars">{{barcode tracking_number "code128"}}</div>
    <p class="mono lbl-track">{{tracking_number}}</p>
  </section>
</main>`;

const SHIPPING_LABEL_CSS = `@page { size: 4in 6in; margin: 4mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: {{brand.font_stack}}; color: #09090b; font-size: 11px; line-height: 1.35; }
.mono { font-family: "JetBrains Mono", ui-monospace, monospace; }
.lbl { border: 2px solid #09090b; height: calc(6in - 8mm); display: flex; flex-direction: column; }
.lbl-top { display: grid; grid-template-columns: 72px 1fr auto; border-bottom: 2px solid #09090b; align-items: stretch; }
.lbl-class { display: grid; place-items: center; font-size: 30px; font-weight: 800; border-right: 2px solid #09090b; background: #09090b; color: #fff; }
.lbl-carrier { padding: 8px 10px; display: flex; flex-direction: column; justify-content: center; }
.lbl-carrier strong { font-size: 14px; text-transform: uppercase; letter-spacing: 0.04em; }
.lbl-carrier span { font-size: 10px; color: #3f3f46; }
.lbl-weight { padding: 8px 10px; border-left: 2px solid #09090b; display: grid; place-items: center; font-weight: 700; font-size: 12px; }
.lbl-cap { margin: 0 0 2px; font-size: 8.5px; font-weight: 800; letter-spacing: 0.1em; color: #52525b; text-transform: uppercase; }
.lbl-from { padding: 8px 10px; border-bottom: 1.5px solid #09090b; font-size: 10px; }
.lbl-from p { margin: 0; }
.lbl-to { padding: 12px 12px 14px; border-bottom: 2px solid #09090b; flex: 1; }
.lbl-to p { margin: 0 0 2px; font-size: 13px; }
.lbl-to-name { font-size: 16px !important; font-weight: 800; }
.lbl-to-city { font-size: 15px !important; font-weight: 700; text-transform: uppercase; }
.lbl-route { display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; padding: 8px 10px; border-bottom: 2px solid #09090b; align-items: center; }
.lbl-route strong { display: block; font-size: 13px; }
.lbl-barcode { padding: 10px 10px 8px; text-align: center; background: #fff; }
.lbl-bars svg { width: 100%; max-height: 68px; height: auto; }
.lbl-track { margin: 4px 0 0; font-size: 11px; font-weight: 700; letter-spacing: 0.12em; }`;

/* ------------------------------------------------------------------ */
/* 3. Warehouse Packing Slip (PDF, A4)                                */
/* ------------------------------------------------------------------ */

const PACKING_SLIP_HTML = `<article class="slip">
  <header class="slip-head">
    <div>
      <p class="slip-kicker">Packing Slip</p>
      <h1>{{default store_name brand.name}}</h1>
      <p class="slip-muted">{{store_url}}</p>
    </div>
    <div class="slip-right">
      {{qr order_lookup_url size=68 margin=1}}
      <div>
        <p class="mono"><strong>Order #{{order_number}}</strong></p>
        <p class="slip-muted">{{date order_date "medium"}}</p>
      </div>
    </div>
  </header>

  <section class="slip-addr">
    <div>
      <p class="slip-cap">Ship to</p>
      <p><strong>{{shipping.name}}</strong></p>
      <p>{{shipping.address}}</p>
      <p>{{shipping.city_state_zip}}</p>
    </div>
    <div>
      <p class="slip-cap">Shipping method</p>
      <p><strong>{{shipping_method}}</strong></p>
      <p class="slip-muted">Warehouse: {{warehouse}}</p>
    </div>
  </section>

  <table>
    <thead>
      <tr>
        <th style="width:28px"></th>
        <th>SKU</th>
        <th>Item</th>
        <th class="num">Qty</th>
      </tr>
    </thead>
    <tbody>
      {{#each items}}
      <tr>
        <td><span class="box"></span></td>
        <td class="mono">{{sku}}</td>
        <td><strong>{{name}}</strong>{{#if variant}}<span class="slip-var">{{variant}}</span>{{/if}}</td>
        <td class="num mono">{{quantity}}</td>
      </tr>
      {{/each}}
    </tbody>
  </table>

  <footer class="slip-foot">
    <div>
      <p class="slip-cap">Returns &amp; support</p>
      <p>{{return_note}}</p>
    </div>
    <p class="slip-muted">{{default footer_text brand.footer_text}}</p>
  </footer>
</article>`;

const PACKING_SLIP_CSS = `@page { size: A4; margin: 15mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: {{brand.font_stack}}; color: {{brand.text_color}}; font-size: 12.5px; line-height: 1.5; }
.mono { font-family: "JetBrains Mono", ui-monospace, monospace; }
.slip-head { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 18px; border-bottom: 2px solid {{brand.primary_color}}; }
.slip-kicker { margin: 0 0 2px; font-size: 10px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: {{brand.accent_color}}; }
h1 { margin: 0; font-size: 20px; color: {{brand.primary_color}}; }
.slip-right { display: flex; gap: 12px; align-items: center; text-align: right; }
.slip-right p { margin: 0; }
.slip-muted { color: #71717a; font-size: 11.5px; margin: 2px 0 0; }
.slip-addr { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 20px 0; padding: 14px 16px; border: 1px solid #e4e4e7; border-radius: 8px; background: #fafaf9; }
.slip-addr p { margin: 0 0 2px; }
.slip-cap { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #71717a; margin-bottom: 4px !important; }
table { width: 100%; border-collapse: collapse; }
th { padding: 8px; border-bottom: 1.5px solid #18181b; text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: #71717a; }
td { padding: 10px 8px; border-bottom: 1px solid #e4e4e7; vertical-align: middle; }
.num { text-align: right !important; }
.box { display: inline-block; width: 14px; height: 14px; border: 1.5px solid #71717a; border-radius: 3px; }
.slip-var { display: block; font-size: 11px; color: #71717a; }
.slip-foot { margin-top: 32px; padding-top: 14px; border-top: 1px solid #e4e4e7; display: flex; justify-content: space-between; gap: 16px; font-size: 11.5px; }
.slip-foot p { margin: 0; }`;

/* ------------------------------------------------------------------ */
/* 4. Agency SEO Monthly Report (PDF, A4 with SVG chart)              */
/* ------------------------------------------------------------------ */

const SEO_REPORT_HTML = `<article class="rep">
  <header class="rep-head">
    <div>
      <p class="rep-kicker">Monthly Performance Report · {{period}}</p>
      <h1>{{client_name}} — Organic Growth</h1>
    </div>
    <p class="rep-agency">{{default agency_name brand.name}}</p>
  </header>

  <section class="rep-kpis">
    <div class="kpi"><span>Organic clicks</span><strong class="mono">{{number clicks}}</strong><small>{{clicks_delta}} vs prev month</small></div>
    <div class="kpi"><span>Impressions</span><strong class="mono">{{number impressions}}</strong><small>{{impressions_delta}} vs prev month</small></div>
    <div class="kpi"><span>Avg position</span><strong class="mono">{{avg_position}}</strong><small>Top 100 queries</small></div>
    <div class="kpi"><span>Conversions</span><strong class="mono">{{number conversions}}</strong><small>{{conversion_rate}} CVR</small></div>
  </section>

  <section class="rep-chart">
    <h2>Weekly organic sessions</h2>
    <div class="chart-wrap">{{chart weekly_sessions "bar"}}</div>
  </section>

  <section>
    <h2>Top performing keywords</h2>
    <table>
      <thead>
        <tr><th>Keyword</th><th class="num">Position</th><th class="num">Clicks</th><th class="num">Change</th></tr>
      </thead>
      <tbody>
        {{#each keywords}}
        <tr>
          <td><strong>{{term}}</strong></td>
          <td class="num mono">{{position}}</td>
          <td class="num mono">{{number clicks}}</td>
          <td class="num mono">{{change}}</td>
        </tr>
        {{/each}}
      </tbody>
    </table>
  </section>

  <section class="rep-notes">
    <h2>Next month priorities</h2>
    <p>{{summary}}</p>
  </section>
</article>`;

const SEO_REPORT_CSS = `@page { size: A4; margin: 15mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: {{brand.font_stack}}; color: {{brand.text_color}}; font-size: 12px; line-height: 1.5; }
.mono { font-family: "JetBrains Mono", ui-monospace, monospace; font-variant-numeric: tabular-nums; }
.rep-head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid {{brand.primary_color}}; padding-bottom: 14px; margin-bottom: 20px; }
.rep-kicker { margin: 0 0 4px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: {{brand.accent_color}}; }
h1 { margin: 0; font-size: 22px; color: {{brand.primary_color}}; letter-spacing: -0.02em; }
h2 { margin: 0 0 10px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #52525b; }
.rep-agency { margin: 0; font-weight: 600; color: #71717a; }
.rep-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 22px; }
.kpi { padding: 12px 14px; border: 1px solid #e4e4e7; border-radius: 8px; background: #fafaf9; }
.kpi span { display: block; font-size: 10.5px; color: #71717a; }
.kpi strong { display: block; font-size: 20px; color: {{brand.primary_color}}; margin: 4px 0 2px; }
.kpi small { font-size: 10.5px; color: #15803d; font-weight: 600; }
.rep-chart { padding: 14px 16px; border: 1px solid #e4e4e7; border-radius: 8px; margin-bottom: 22px; }
.chart-wrap svg { width: 100%; height: 150px; }
table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
th { padding: 8px; border-bottom: 1.5px solid #18181b; text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #71717a; }
td { padding: 9px 8px; border-bottom: 1px solid #e4e4e7; }
.num { text-align: right !important; }
.rep-notes { padding: 14px 16px; border-left: 3px solid {{brand.accent_color}}; background: #fafaf9; }
.rep-notes p { margin: 0; color: #3f3f46; }`;

/* ------------------------------------------------------------------ */
/* 5. Conference Badge A6 (PDF, 105mm x 148mm)                        */
/* ------------------------------------------------------------------ */

const CONFERENCE_BADGE_HTML = `<main class="badge">
  <div class="slot" aria-hidden="true"></div>
  <header class="badge-top">
    <span class="badge-event">{{event_name}}</span>
    <span class="badge-date mono">{{event_date}}</span>
  </header>
  <section class="badge-body">
    <span class="badge-role">{{role}}</span>
    <h1>{{attendee_name}}</h1>
    <p class="badge-title">{{job_title}}</p>
    <p class="badge-org">{{company}}</p>
  </section>
  <footer class="badge-foot">
    <div class="badge-qr">{{qr checkin_url size=74 margin=1}}</div>
    <div>
      <p class="badge-id mono">{{badge_id}}</p>
      <p class="badge-loc">{{venue}}</p>
    </div>
  </footer>
</main>`;

const CONFERENCE_BADGE_CSS = `@page { size: 105mm 148mm; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; width: 105mm; height: 148mm; font-family: {{brand.font_stack}}; color: {{brand.text_color}}; background: #ffffff; }
.mono { font-family: "JetBrains Mono", ui-monospace, monospace; }
.badge { width: 105mm; height: 148mm; padding: 8mm 8mm 7mm; display: flex; flex-direction: column; border: 1px solid #e4e4e7; }
.slot { width: 22mm; height: 4mm; margin: 0 auto 6mm; border-radius: 999px; border: 1px solid #d4d4d8; background: #f4f4f5; }
.badge-top { display: flex; justify-content: space-between; align-items: center; padding-bottom: 5mm; border-bottom: 2px solid {{brand.primary_color}}; font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
.badge-date { color: #71717a; }
.badge-body { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 6mm 0; }
.badge-role { align-self: flex-start; padding: 3px 10px; border-radius: 4px; background: {{brand.accent_color}}; color: #fff; font-size: 9.5px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 5mm; }
h1 { margin: 0 0 3mm; font-size: 26px; line-height: 1.08; letter-spacing: -0.03em; color: {{brand.primary_color}}; }
.badge-title { margin: 0 0 2px; font-size: 13px; font-weight: 500; color: #3f3f46; }
.badge-org { margin: 0; font-size: 13px; font-weight: 700; color: #18181b; }
.badge-foot { display: flex; align-items: center; gap: 12px; padding-top: 5mm; border-top: 1px solid #e4e4e7; }
.badge-foot p { margin: 0; }
.badge-id { font-size: 11px; font-weight: 700; color: #18181b; }
.badge-loc { font-size: 10px; color: #71717a; margin-top: 2px !important; }`;

/* ------------------------------------------------------------------ */
/* 6. Shopify Sale Ad (Image, 1080x1080)                              */
/* ------------------------------------------------------------------ */

const SHOPIFY_SALE_AD_HTML = `<div class="ad">
  <header class="ad-top">
    <span class="ad-brand">{{default store_name brand.name}}</span>
    <span class="ad-pill">{{discount_badge}}</span>
  </header>
  <main class="ad-main">
    <p class="ad-eyebrow">{{eyebrow}}</p>
    <h1>{{product_name}}</h1>
    <p class="ad-sub">{{subtitle}}</p>
  </main>
  <footer class="ad-foot">
    <div class="ad-price">
      <span class="ad-old">{{old_price}}</span>
      <span class="ad-new">{{sale_price}}</span>
    </div>
    <span class="ad-cta">{{call_to_action}}</span>
  </footer>
</div>`;

const SHOPIFY_SALE_AD_CSS = `* { box-sizing: border-box; }
html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; font-family: {{brand.font_stack}}; }
.ad { width: 100%; height: 100%; padding: 72px; display: flex; flex-direction: column; justify-content: space-between; background: {{brand.primary_color}}; color: #ffffff; }
.ad-top { display: flex; justify-content: space-between; align-items: center; }
.ad-brand { font-size: 24px; font-weight: 700; letter-spacing: -0.02em; opacity: 0.9; }
.ad-pill { padding: 12px 24px; border-radius: 999px; background: {{brand.accent_color}}; color: #ffffff; font-size: 22px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; }
.ad-eyebrow { margin: 0 0 20px; font-size: 22px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: {{brand.accent_color}}; }
h1 { margin: 0 0 24px; font-size: 86px; font-weight: 800; line-height: 1.02; letter-spacing: -0.04em; }
.ad-sub { margin: 0; font-size: 30px; line-height: 1.4; opacity: 0.8; max-width: 820px; }
.ad-foot { display: flex; justify-content: space-between; align-items: flex-end; padding-top: 40px; border-top: 1px solid rgba(255,255,255,0.18); }
.ad-old { display: block; font-size: 28px; text-decoration: line-through; opacity: 0.55; }
.ad-new { display: block; font-size: 64px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.05; }
.ad-cta { padding: 20px 36px; border-radius: 10px; background: #ffffff; color: #111113; font-size: 26px; font-weight: 700; }`;

/* ------------------------------------------------------------------ */
/* 7. SaaS Changelog Card (Image, 1200x630)                           */
/* ------------------------------------------------------------------ */

const CHANGELOG_CARD_HTML = `<div class="cl">
  <header class="cl-head">
    <span class="cl-ver mono">{{version}}</span>
    <span class="cl-date mono">{{date release_date "medium"}}</span>
  </header>
  <main class="cl-body">
    <h1>{{headline}}</h1>
    <ul>
      {{#each highlights}}<li>{{this}}</li>{{/each}}
    </ul>
  </main>
  <footer class="cl-foot">
    <span>{{default product_name brand.name}}</span>
    <span class="mono">{{changelog_url}}</span>
  </footer>
</div>`;

const CHANGELOG_CARD_CSS = `* { box-sizing: border-box; }
html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; font-family: {{brand.font_stack}}; }
.mono { font-family: "JetBrains Mono", ui-monospace, monospace; }
.cl { width: 100%; height: 100%; padding: 56px 64px; display: flex; flex-direction: column; justify-content: space-between; background: #111113; color: #f4f4f5; }
.cl-head { display: flex; justify-content: space-between; align-items: center; }
.cl-ver { padding: 6px 14px; border-radius: 6px; background: {{brand.accent_color}}; color: #ffffff; font-size: 18px; font-weight: 700; }
.cl-date { font-size: 18px; color: #a1a1aa; }
h1 { margin: 0 0 24px; font-size: 54px; font-weight: 800; line-height: 1.08; letter-spacing: -0.035em; color: #ffffff; }
ul { margin: 0; padding-left: 24px; display: grid; gap: 10px; font-size: 23px; color: #d4d4d8; }
.cl-foot { display: flex; justify-content: space-between; align-items: center; padding-top: 24px; border-top: 1px solid #27272a; font-size: 18px; color: #a1a1aa; }`;

/* ------------------------------------------------------------------ */
/* 8. Testimonial Quote Card (Image, 1080x1080)                       */
/* ------------------------------------------------------------------ */

const TESTIMONIAL_CARD_HTML = `<div class="tq">
  <div class="tq-stars" aria-label="5 out of 5 stars">★★★★★</div>
  <blockquote>“{{quote}}”</blockquote>
  <footer class="tq-foot">
    <div>
      <p class="tq-name">{{author_name}}</p>
      <p class="tq-role">{{author_role}} · {{company}}</p>
    </div>
    <span class="tq-brand">{{default product_name brand.name}}</span>
  </footer>
</div>`;

const TESTIMONIAL_CARD_CSS = `* { box-sizing: border-box; }
html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; font-family: {{brand.font_stack}}; }
.tq { width: 100%; height: 100%; padding: 84px; display: flex; flex-direction: column; justify-content: space-between; background: #fafaf9; color: {{brand.text_color}}; border-top: 12px solid {{brand.accent_color}}; }
.tq-stars { font-size: 36px; letter-spacing: 6px; color: {{brand.accent_color}}; }
blockquote { margin: 0; font-size: 46px; font-weight: 600; line-height: 1.28; letter-spacing: -0.025em; color: {{brand.primary_color}}; }
.tq-foot { display: flex; justify-content: space-between; align-items: flex-end; padding-top: 36px; border-top: 1px solid #e4e4e7; }
.tq-name { margin: 0; font-size: 28px; font-weight: 700; color: {{brand.primary_color}}; }
.tq-role { margin: 4px 0 0; font-size: 22px; color: #71717a; }
.tq-brand { font-size: 20px; font-weight: 700; color: #71717a; text-transform: uppercase; letter-spacing: 0.08em; }`;

export const EXPANDED_TEMPLATE_SPECS: readonly BuiltinTemplateSpec[] = [
  {
    slug: "stripe-style-invoice",
    name: "SaaS Invoice (Clean)",
    description: "Minimal B2B SaaS invoice with issue/due metadata, status pill, itemized table, tax summary and scan-to-pay QR code.",
    category: "invoices",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: STRIPE_INVOICE_HTML,
    css: STRIPE_INVOICE_CSS,
    sample_data: {
      issuer_name: "Acme Cloud Inc.",
      issuer_address: "548 Market St, San Francisco, CA",
      issuer_email: "billing@acme.cloud",
      issuer_tax_id: "US 88-1029481",
      logo_url: "",
      invoice_number: "9F4A21-0018",
      issue_date: "2026-12-01",
      due_date: "2026-12-15",
      status: "Open",
      currency_code: "USD",
      customer: { name: "Jordan Lee", company: "Relay Ops Ltd.", email: "finance@relayops.io", address: "120 Bishopsgate, London" },
      items: [
        { description: "Growth Plan", period: "Dec 1 – Dec 31, 2026", quantity: 1, unit_price: 79, amount: 79 },
        { description: "Additional 5,000 Credit Pack", period: "One-time top-up", quantity: 1, unit_price: 79, amount: 79 }
      ],
      subtotal: 158,
      tax_label: "Sales tax (0%)",
      tax: 0,
      amount_due: 158,
      payment_url: "https://pay.acme.cloud/i/9F4A21-0018",
      notes: "Questions? Reply to billing@acme.cloud.",
      footer_text: ""
    },
    field_hints: {
      currency_code: { title: "Currency", description: "ISO 4217 code such as USD, EUR or GBP." },
      payment_url: { title: "Payment URL", description: "Encoded into the scan-to-pay QR code." },
      items: { title: "Line items", minItems: 1 }
    }
  },
  {
    slug: "shipping-label-barcode",
    name: "Shipping Label (4x6 + Barcode)",
    description: "4x6 inch thermal shipping label with service class badge, sender/recipient blocks, route code, QR tracking link and Code-128 barcode.",
    category: "ecommerce",
    kind: "pdf",
    default_format: "pdf",
    width: 384,
    height: 576,
    page_format: "custom",
    landscape: false,
    html: SHIPPING_LABEL_HTML,
    css: SHIPPING_LABEL_CSS,
    sample_data: {
      service_code: "P",
      carrier_name: "USPS Priority",
      service_name: "2-Day Parcel",
      weight: "2.4 LB",
      from: { name: "Northwind Fulfillment", street: "400 Logistics Way", city_state_zip: "RENO, NV 89506" },
      to: { name: "Elena Vance", company: "Studio Vance", street: "742 Evergreen Ave, Apt 4B", city_state_zip: "BROOKLYN, NY 11211", country: "USA" },
      route_code: "R042-NYC",
      order_id: "ORD-90418",
      tracking_number: "9400111899223481920412",
      tracking_url: "https://track.example.com/9400111899223481920412"
    },
    field_hints: {
      tracking_number: { title: "Tracking number", description: "Rendered as a scannable Code-128 barcode." },
      tracking_url: { title: "Tracking URL", description: "Encoded into the label QR code." }
    }
  },
  {
    slug: "packing-slip",
    name: "Warehouse Packing Slip",
    description: "Clean A4 order fulfillment packing slip with pick checkboxes, SKU codes, shipping details and order QR code.",
    category: "ecommerce",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: PACKING_SLIP_HTML,
    css: PACKING_SLIP_CSS,
    sample_data: {
      store_name: "Northwind Goods",
      store_url: "northwindgoods.com",
      order_number: "NW-48102",
      order_date: "2026-12-12",
      order_lookup_url: "https://northwindgoods.com/orders/NW-48102",
      shipping: { name: "Elena Vance", address: "742 Evergreen Ave, Apt 4B", city_state_zip: "Brooklyn, NY 11211" },
      shipping_method: "Express 2-Day Air",
      warehouse: "US-EAST-2",
      items: [
        { sku: "NW-MUG-01", name: "Ceramic Pour-Over Mug", variant: "Matte Charcoal", quantity: 2 },
        { sku: "NW-FLT-50", name: "Unbleached Paper Filters (50pk)", variant: "Size 02", quantity: 1 },
        { sku: "NW-KTL-09", name: "Gooseneck Kettle 800ml", variant: "Brushed Steel", quantity: 1 }
      ],
      return_note: "Free 30-day returns via northwindgoods.com/returns.",
      footer_text: ""
    }
  },
  {
    slug: "agency-seo-report",
    name: "Agency SEO Monthly Report",
    description: "Executive A4 SEO report with 4 KPI cards, an inline SVG session bar chart, top keywords table and next-month summary.",
    category: "reports",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: SEO_REPORT_HTML,
    css: SEO_REPORT_CSS,
    sample_data: {
      client_name: "Lumen Analytics",
      agency_name: "Signal Digital",
      period: "November 2026",
      clicks: 48290,
      clicks_delta: "+18.4%",
      impressions: 1240000,
      impressions_delta: "+12.1%",
      avg_position: "11.4",
      conversions: 912,
      conversion_rate: "1.89%",
      weekly_sessions: [
        { label: "Wk 1", value: 9400 },
        { label: "Wk 2", value: 11200 },
        { label: "Wk 3", value: 12800 },
        { label: "Wk 4", value: 14890 }
      ],
      keywords: [
        { term: "automated invoice pdf api", position: 2, clicks: 4120, change: "+3" },
        { term: "html to pdf node", position: 4, clicks: 3480, change: "+1" },
        { term: "dynamic og image generator", position: 3, clicks: 2910, change: "+5" }
      ],
      summary: "Focus next month on technical schema markup for comparison pages and expanding developer integration guides."
    }
  },
  {
    slug: "conference-badge-a6",
    name: "Conference Badge (A6)",
    description: "Print-ready A6 event pass with lanyard cutout, role color badge, attendee details and check-in QR code.",
    category: "tickets",
    kind: "pdf",
    default_format: "pdf",
    width: 397,
    height: 559,
    page_format: "custom",
    landscape: false,
    html: CONFERENCE_BADGE_HTML,
    css: CONFERENCE_BADGE_CSS,
    sample_data: {
      event_name: "EdgeConf 2026",
      event_date: "DEC 18–19",
      role: "Speaker",
      attendee_name: "Maya Rodriguez",
      job_title: "Principal Systems Architect",
      company: "CloudScale Labs",
      checkin_url: "https://edgeconf.dev/pass/EC26-0412",
      badge_id: "EC26-0412",
      venue: "Moscone West · San Francisco"
    }
  },
  {
    slug: "shopify-sale-ad",
    name: "E-Commerce Sale Ad (Square)",
    description: "1080x1080 high-contrast promotional product card with discount pill, strikethrough pricing and bold CTA.",
    category: "ecommerce",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: SHOPIFY_SALE_AD_HTML,
    css: SHOPIFY_SALE_AD_CSS,
    sample_data: {
      store_name: "Northwind Audio",
      discount_badge: "30% OFF",
      eyebrow: "Limited Winter Drop",
      product_name: "Studio Monitor Headphones",
      subtitle: "40mm planar drivers, 48-hour battery and lossless USB-C audio.",
      old_price: "$299",
      sale_price: "$209",
      call_to_action: "Shop now →"
    }
  },
  {
    slug: "saas-changelog-card",
    name: "SaaS Changelog Card (1200x630)",
    description: "Dark-mode 1200x630 social release card with version badge, release date, headline and bulleted highlights.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1200,
    height: 630,
    page_format: "a4",
    landscape: false,
    html: CHANGELOG_CARD_HTML,
    css: CHANGELOG_CARD_CSS,
    sample_data: {
      version: "v2.4.0",
      release_date: "2026-12-15",
      headline: "Bulk CSV rendering & signed custom fonts",
      highlights: [
        "Queue-backed batch jobs up to 1,000 personalized PDFs",
        "Zero-bloat signed .woff2 font delivery on edge CDN",
        "GitHub & Google OAuth + multi-workspace switching"
      ],
      product_name: "RenderStamp",
      changelog_url: "renderstamp.com/changelog"
    }
  },
  {
    slug: "testimonial-quote-card",
    name: "Editorial Testimonial Card",
    description: "1080x1080 editorial customer quote graphic with 5-star rating, clean top accent bar and author attribution.",
    category: "social",
    kind: "image",
    default_format: "png",
    width: 1080,
    height: 1080,
    page_format: "a4",
    landscape: false,
    html: TESTIMONIAL_CARD_HTML,
    css: TESTIMONIAL_CARD_CSS,
    sample_data: {
      quote: "We replaced our flaky Puppeteer cluster with one RenderStamp API call and cut PDF latency by 70%.",
      author_name: "Samira Patel",
      author_role: "VP of Engineering",
      company: "FinLedger",
      product_name: "RenderStamp"
    }
  }
];
