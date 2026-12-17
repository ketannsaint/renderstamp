/**
 * Built-in PDF document templates (v1.0 flagship set).
 *
 *   invoice-modern      A4 portrait invoice with items table, totals and pay QR
 *   certificate-course  A4 landscape course certificate with verify QR
 *   quote-proposal      A4 portrait proposal with pricing and signature block
 *   event-ticket        210mm x 90mm print ticket with perforated QR stub
 *
 * Every template:
 *   - re-skins automatically from the Brand Kit via {{brand.*}} CSS variables,
 *   - loads Google Fonts with crossorigin="anonymous" and system fallbacks,
 *   - declares explicit @page CSS and avoids breaking rows/cards across pages,
 *   - ships realistic sample_data whose numbers add up.
 *
 * Markup must stay within the shared compiler syntax (no eval, no else-if).
 */

import type { BuiltinTemplateSpec } from "./index.js";

const FONT_PRECONNECT =
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous">\n';

function fontLinks(families: string): string {
  return (
    FONT_PRECONNECT +
    `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families}&display=swap" crossorigin="anonymous">\n`
  );
}

/** Brand Kit hooks shared by every PDF template. */
const BRAND_VARS =
  ":root{--tpl-primary:{{brand.primary_color}};--tpl-accent:{{brand.accent_color}};" +
  "--tpl-text:{{brand.text_color}};--tpl-font:{{brand.font_stack}}}\n";

const PRINT_BASE = `*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0;background:#ffffff}
body{font-family:var(--tpl-font);color:var(--tpl-text);-webkit-print-color-adjust:exact;print-color-adjust:exact;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%}
.rc-qr{display:block}
`;

/* ------------------------------------------------------------------ */
/* invoice-modern                                                      */
/* ------------------------------------------------------------------ */

const INVOICE_MODERN_HTML = `${fontLinks("family=Inter:wght@400;500;600;700;800")}<div class="inv">
  <header class="inv-head">
    <div class="inv-brand">
      {{#if logo_url}}<img class="inv-logo" src="{{logo_url}}" alt="Logo">{{else}}{{#if brand.has_logo}}<img class="inv-logo" src="{{brand.logo_url}}" alt="Logo">{{/if}}{{/if}}
      <div class="inv-company-block">
        <div class="inv-company">{{default company_name brand.name}}</div>
        {{#if company_address}}<div class="inv-muted inv-pre">{{company_address}}</div>{{/if}}
        {{#if company_email}}<div class="inv-muted">{{company_email}}</div>{{/if}}
        {{#if company_tax_id}}<div class="inv-muted">Tax ID: {{company_tax_id}}</div>{{/if}}
      </div>
    </div>
    <div class="inv-title">
      <h1>Invoice</h1>
      <div class="inv-number">No. {{invoice_number}}</div>
    </div>
  </header>

  <section class="inv-meta">
    <div class="inv-billto">
      <div class="inv-label">Bill to</div>
      <div class="inv-strong">{{client.name}}</div>
      {{#if client.company}}<div>{{client.company}}</div>{{/if}}
      {{#if client.address}}<div class="inv-muted inv-pre">{{client.address}}</div>{{/if}}
      {{#if client.email}}<div class="inv-muted">{{client.email}}</div>{{/if}}
    </div>
    <dl class="inv-dates">
      <div><dt>Issue date</dt><dd>{{date issue_date "long"}}</dd></div>
      <div><dt>Due date</dt><dd>{{date due_date "long"}}</dd></div>
      {{#if po_number}}<div><dt>PO number</dt><dd>{{po_number}}</dd></div>{{/if}}
    </dl>
  </section>

  <table class="inv-table">
    <thead>
      <tr>
        <th class="inv-col-desc">Description</th>
        <th class="inv-num">Qty</th>
        <th class="inv-num">Unit price</th>
        <th class="inv-num">Amount</th>
      </tr>
    </thead>
    <tbody>
      {{#each items}}<tr>
        <td class="inv-col-desc"><div class="inv-strong">{{description}}</div>{{#if details}}<div class="inv-muted inv-small">{{details}}</div>{{/if}}</td>
        <td class="inv-num">{{number quantity}}</td>
        <td class="inv-num">{{currency unit_price ../currency_code}}</td>
        <td class="inv-num inv-strong">{{currency amount ../currency_code}}</td>
      </tr>{{/each}}
    </tbody>
  </table>

  <section class="inv-bottom">
    <div class="inv-pay">
      {{#if payment_notes}}<div class="inv-label">Payment details</div><div class="inv-pre inv-small">{{payment_notes}}</div>{{/if}}
      {{#if payment_url}}<div class="inv-qr-row">{{qr payment_url size=104 margin=1}}<div class="inv-small"><div class="inv-strong">Scan to pay online</div><div class="inv-muted inv-break">{{payment_url}}</div></div></div>{{/if}}
    </div>
    <div class="inv-totals">
      <div class="inv-row"><span>Subtotal</span><span>{{currency subtotal currency_code}}</span></div>
      {{#if discount}}<div class="inv-row"><span>{{default discount_label "Discount"}}</span><span>-{{currency discount currency_code}}</span></div>{{/if}}
      {{#if tax}}<div class="inv-row"><span>{{default tax_label "Tax"}}{{#if tax_rate}} ({{number tax_rate}}%){{/if}}</span><span>{{currency tax currency_code}}</span></div>{{/if}}
      <div class="inv-due"><span>Total due</span><strong>{{currency total currency_code}}</strong></div>
    </div>
  </section>

  <footer class="inv-foot">{{default footer_text brand.footer_text}}</footer>
</div>
`;

const INVOICE_MODERN_CSS = `${BRAND_VARS}@page{size:A4;margin:14mm 14mm 16mm}
${PRINT_BASE}body{font-size:9.5pt;line-height:1.5}
@media screen{body{background:#ffffff}.inv{max-width:210mm;margin:0 auto;padding:14mm}}
.inv-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10mm;padding-bottom:7mm;border-bottom:2.5pt solid var(--tpl-primary)}
.inv-brand{display:flex;align-items:center;gap:5mm;min-width:0}
.inv-logo{max-height:16mm;max-width:42mm;object-fit:contain}
.inv-company{font-size:14pt;font-weight:700;color:var(--tpl-primary);line-height:1.25}
.inv-title{text-align:right;flex:0 0 auto}
.inv-title h1{margin:0;font-size:26pt;font-weight:800;line-height:1;letter-spacing:.04em;text-transform:uppercase;color:var(--tpl-primary)}
.inv-number{margin-top:2mm;font-size:10pt;font-weight:600;color:var(--tpl-accent)}
.inv-meta{display:flex;justify-content:space-between;gap:10mm;margin:8mm 0 7mm}
.inv-billto{max-width:95mm}
.inv-label{margin-bottom:1.5mm;font-size:7.5pt;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--tpl-accent)}
.inv-strong{font-weight:600}
.inv-muted{color:#64748b}
.inv-small{font-size:8.5pt}
.inv-pre{white-space:pre-line}
.inv-break{word-break:break-all}
.inv-dates{margin:0;display:grid;grid-template-columns:auto;gap:2mm;min-width:60mm}
.inv-dates div{display:flex;justify-content:space-between;gap:6mm;padding:2mm 3mm;border-radius:1.5mm;background:color-mix(in srgb,var(--tpl-accent) 7%,#ffffff)}
.inv-dates dt{color:#64748b}
.inv-dates dd{margin:0;font-weight:600}
.inv-table{width:100%;border-collapse:collapse}
.inv-table thead{display:table-header-group}
.inv-table th{padding:2.6mm 3mm;font-size:7.5pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase;text-align:left;color:#ffffff;background:var(--tpl-primary)}
.inv-table td{padding:3mm;border-bottom:.6pt solid #e2e8f0;vertical-align:top}
.inv-table tbody tr:nth-child(even) td{background:#f8fafc}
.inv-table tr{break-inside:avoid;page-break-inside:avoid}
.inv-table .inv-num{text-align:right;white-space:nowrap}
.inv-col-desc{width:52%}
.inv-bottom{display:flex;justify-content:space-between;align-items:flex-start;gap:10mm;margin-top:8mm;break-inside:avoid;page-break-inside:avoid}
.inv-pay{flex:1;min-width:0;display:flex;flex-direction:column;gap:4mm}
.inv-qr-row{display:flex;align-items:center;gap:4mm}
.inv-totals{width:76mm;flex:0 0 auto}
.inv-row{display:flex;justify-content:space-between;gap:4mm;padding:1.8mm 0;border-bottom:.6pt solid #eef2f7}
.inv-due{display:flex;justify-content:space-between;align-items:center;gap:4mm;margin-top:3mm;padding:4mm 5mm;border-radius:2.5mm;color:#ffffff;background:var(--tpl-accent)}
.inv-due span{white-space:nowrap;font-size:8pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.inv-due strong{font-size:15pt;font-weight:800}
.inv-foot{margin-top:12mm;padding-top:4mm;border-top:.6pt solid #e2e8f0;font-size:8.5pt;color:#64748b;text-align:center}
.inv-foot:empty{display:none}
`;

/* ------------------------------------------------------------------ */
/* certificate-course                                                  */
/* ------------------------------------------------------------------ */

const CERTIFICATE_CREST_SVG = `<svg class="cert-crest-svg" viewBox="0 0 120 120" width="88" height="88" aria-hidden="true">
          <circle cx="60" cy="60" r="56" class="cert-c-ring"/>
          <circle cx="60" cy="60" r="46" class="cert-c-fill"/>
          <path d="M60 30l8.8 17.8 19.7 2.9-14.2 13.9 3.4 19.6L60 75l-17.6 9.2 3.4-19.6-14.2-13.9 19.7-2.9z" class="cert-c-star"/>
          <path d="M34 96c8 6 16 9 26 9s18-3 26-9" class="cert-c-arc"/>
        </svg>`;

const CERTIFICATE_COURSE_HTML = `${fontLinks("family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600")}<div class="cert">
  <div class="cert-frame">
    <div class="cert-inner">
      <span class="cert-corner cert-tl"></span><span class="cert-corner cert-tr"></span><span class="cert-corner cert-bl"></span><span class="cert-corner cert-br"></span>
      <div class="cert-crest">
        {{#if logo_url}}<img class="cert-logo" src="{{logo_url}}" alt="Logo">{{else}}{{#if brand.has_logo}}<img class="cert-logo" src="{{brand.logo_url}}" alt="Logo">{{else}}${CERTIFICATE_CREST_SVG}{{/if}}{{/if}}
      </div>
      <div class="cert-org">{{default organization_name brand.name}}</div>
      <h1 class="cert-title">{{default certificate_title "Certificate of Completion"}}</h1>
      <p class="cert-lead">{{default presented_text "This certificate is proudly presented to"}}</p>
      <div class="cert-recipient">{{recipient_name}}</div>
      <p class="cert-lead">{{default achievement_text "for successfully completing the course"}}</p>
      <div class="cert-course">{{course_title}}</div>
      <div class="cert-facts">
        <span>Completed {{date completion_date "long"}}</span>
        {{#if hours}}<span class="cert-dot"></span><span>{{number hours}} learning hours</span>{{/if}}
        {{#if grade}}<span class="cert-dot"></span><span>{{grade}}</span>{{/if}}
      </div>
      <div class="cert-foot">
        <div class="cert-sig">
          <div class="cert-sig-name">{{instructor_name}}</div>
          <div class="cert-sig-line"></div>
          <div class="cert-sig-role">{{default instructor_title "Instructor"}}</div>
        </div>
        <div class="cert-verify">
          {{#if verify_url}}{{qr verify_url size=84 margin=1}}<div class="cert-verify-label">Scan to verify</div>{{/if}}
        </div>
        <div class="cert-sig">
          <div class="cert-sig-name cert-mono">{{credential_id}}</div>
          <div class="cert-sig-line"></div>
          <div class="cert-sig-role">Credential ID</div>
        </div>
      </div>
    </div>
  </div>
</div>
`;

const CERTIFICATE_COURSE_CSS = `${BRAND_VARS}@page{size:A4 landscape;margin:0}
${PRINT_BASE}body{font-size:11pt;line-height:1.45}
.cert{width:297mm;height:209.5mm;padding:8mm;overflow:hidden;background:radial-gradient(circle at 0% 0%,color-mix(in srgb,var(--tpl-accent) 10%,#ffffff) 0,#ffffff 38%),radial-gradient(circle at 100% 100%,color-mix(in srgb,var(--tpl-primary) 9%,#ffffff) 0,#ffffff 40%);background-color:#fffdf9;break-inside:avoid;page-break-inside:avoid}
.cert-frame{height:100%;padding:2.2mm;border:2.4mm solid var(--tpl-primary)}
.cert-inner{position:relative;height:100%;padding:9mm 26mm 8mm;border:.7mm solid var(--tpl-accent);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.cert-corner{position:absolute;width:13mm;height:13mm;border-color:var(--tpl-accent);border-style:solid;border-width:0}
.cert-tl{top:3mm;left:3mm;border-top-width:.9mm;border-left-width:.9mm}
.cert-tr{top:3mm;right:3mm;border-top-width:.9mm;border-right-width:.9mm}
.cert-bl{bottom:3mm;left:3mm;border-bottom-width:.9mm;border-left-width:.9mm}
.cert-br{bottom:3mm;right:3mm;border-bottom-width:.9mm;border-right-width:.9mm}
.cert-crest{margin-bottom:3mm}
.cert-logo{max-height:20mm;max-width:60mm;object-fit:contain;margin:0 auto}
.cert-c-ring{fill:none;stroke:var(--tpl-accent);stroke-width:3}
.cert-c-fill{fill:var(--tpl-primary)}
.cert-c-star{fill:#ffffff}
.cert-c-arc{fill:none;stroke:var(--tpl-accent);stroke-width:3;stroke-linecap:round}
.cert-org{font-size:9pt;font-weight:700;letter-spacing:.24em;text-transform:uppercase;color:var(--tpl-accent)}
.cert-title{margin:3mm 0 4mm;font-family:"Playfair Display",Georgia,"Times New Roman",serif;font-size:30pt;font-weight:700;line-height:1.1;color:var(--tpl-primary)}
.cert-lead{margin:0;font-size:10.5pt;color:#64748b}
.cert-recipient{margin:3mm 0 2.5mm;padding:0 10mm 2mm;border-bottom:.5mm solid var(--tpl-accent);font-family:"Playfair Display",Georgia,"Times New Roman",serif;font-size:40pt;font-style:italic;font-weight:600;line-height:1.15;color:var(--tpl-text);max-width:100%;overflow-wrap:anywhere}
.cert-course{margin:2.5mm 0 3mm;font-size:19pt;font-weight:700;line-height:1.25;color:var(--tpl-primary)}
.cert-facts{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:3mm;font-size:9.5pt;color:#475569}
.cert-dot{width:1.4mm;height:1.4mm;border-radius:50%;background:var(--tpl-accent)}
.cert-foot{width:100%;margin-top:auto;padding-top:6mm;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:12mm}
.cert-sig{display:flex;flex-direction:column;align-items:center}
.cert-sig-name{font-size:11.5pt;font-weight:600;color:var(--tpl-text)}
.cert-mono{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10pt;letter-spacing:.04em}
.cert-sig-line{width:62mm;height:0;margin:2mm 0 1.5mm;border-top:.35mm solid #94a3b8}
.cert-sig-role{font-size:8pt;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#64748b}
.cert-verify{display:flex;flex-direction:column;align-items:center;gap:1mm}
.cert-verify-label{font-size:7pt;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#64748b}
`;

/* ------------------------------------------------------------------ */
/* quote-proposal                                                      */
/* ------------------------------------------------------------------ */

const QUOTE_PROPOSAL_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700")}<div class="qp">
  <header class="qp-banner">
    <div class="qp-brand">
      {{#if logo_url}}<img class="qp-logo" src="{{logo_url}}" alt="Logo">{{else}}{{#if brand.has_logo}}<img class="qp-logo" src="{{brand.logo_url}}" alt="Logo">{{/if}}{{/if}}
      <div class="qp-company">{{default company_name brand.name}}</div>
    </div>
    <div class="qp-kicker">Proposal</div>
    <h1 class="qp-project">{{project_title}}</h1>
    <div class="qp-meta">
      <span>Quote {{quote_number}}</span>
      <span>Issued {{date issue_date "long"}}</span>
      <span>Valid until {{date valid_until "long"}}</span>
    </div>
  </header>

  <section class="qp-parties">
    <div class="qp-card">
      <div class="qp-label">Prepared for</div>
      <div class="qp-strong">{{client.name}}</div>
      {{#if client.company}}<div>{{client.company}}</div>{{/if}}
      {{#if client.email}}<div class="qp-muted">{{client.email}}</div>{{/if}}
    </div>
    <div class="qp-card">
      <div class="qp-label">Prepared by</div>
      <div class="qp-strong">{{prepared_by.name}}</div>
      {{#if prepared_by.title}}<div>{{prepared_by.title}}</div>{{/if}}
      {{#if prepared_by.email}}<div class="qp-muted">{{prepared_by.email}}</div>{{/if}}
    </div>
  </section>

  <section class="qp-section">
    <h2>Executive summary</h2>
    <p class="qp-pre">{{executive_summary}}</p>
  </section>

  <section class="qp-section">
    <h2>Investment</h2>
    <table class="qp-table">
      <thead>
        <tr><th>Item</th><th class="qp-num">Qty</th><th class="qp-num">Rate</th><th class="qp-num">Amount</th></tr>
      </thead>
      <tbody>
        {{#each line_items}}<tr>
          <td><div class="qp-strong">{{name}}</div>{{#if description}}<div class="qp-muted qp-small">{{description}}</div>{{/if}}</td>
          <td class="qp-num">{{number quantity}}</td>
          <td class="qp-num">{{currency unit_price ../currency_code}}</td>
          <td class="qp-num qp-strong">{{currency amount ../currency_code}}</td>
        </tr>{{/each}}
      </tbody>
    </table>
    <div class="qp-totals">
      <div class="qp-row"><span>Subtotal</span><span>{{currency subtotal currency_code}}</span></div>
      {{#if discount}}<div class="qp-row qp-discount"><span>{{default discount_label "Discount"}}</span><span>-{{currency discount currency_code}}</span></div>{{/if}}
      {{#if tax}}<div class="qp-row"><span>{{default tax_label "Tax"}}</span><span>{{currency tax currency_code}}</span></div>{{/if}}
      <div class="qp-total"><span>Total investment</span><strong>{{currency total currency_code}}</strong></div>
    </div>
  </section>

  {{#if terms}}<section class="qp-section">
    <h2>Terms</h2>
    <p class="qp-pre qp-small">{{terms}}</p>
  </section>{{/if}}

  <section class="qp-section qp-accept">
    <h2>Acceptance</h2>
    <p class="qp-small qp-muted">By signing below, both parties agree to the scope and investment described in this proposal. This quote is valid until {{date valid_until "long"}}.</p>
    <div class="qp-sigs">
      <div class="qp-sig">
        <div class="qp-sig-line"></div>
        <div class="qp-strong">{{client.name}}</div>
        <div class="qp-muted qp-small">{{default client.company "Client"}} &middot; Signature &amp; date</div>
      </div>
      <div class="qp-sig">
        <div class="qp-sig-line"></div>
        <div class="qp-strong">{{prepared_by.name}}</div>
        <div class="qp-muted qp-small">{{default company_name brand.name}} &middot; Signature &amp; date</div>
      </div>
    </div>
  </section>

  <footer class="qp-foot">{{default footer_text brand.footer_text}}</footer>
</div>
`;

const QUOTE_PROPOSAL_CSS = `${BRAND_VARS}@page{size:A4;margin:14mm 14mm 16mm}
${PRINT_BASE}body{font-size:9.5pt;line-height:1.55}
@media screen{.qp{max-width:210mm;margin:0 auto;padding:14mm}}
.qp-banner{padding:9mm 10mm;border-radius:4mm;color:#ffffff;background:linear-gradient(135deg,var(--tpl-primary) 0%,color-mix(in srgb,var(--tpl-primary) 55%,var(--tpl-accent)) 100%);break-inside:avoid;page-break-inside:avoid}
.qp-brand{display:flex;align-items:center;gap:4mm;margin-bottom:8mm}
.qp-logo{max-height:12mm;max-width:40mm;object-fit:contain;padding:1.5mm 2.5mm;border-radius:2mm;background:#ffffff}
.qp-company{font-size:11pt;font-weight:700;letter-spacing:.02em}
.qp-kicker{font-size:8pt;font-weight:700;letter-spacing:.22em;text-transform:uppercase;opacity:.8}
.qp-project{margin:2mm 0 5mm;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:24pt;font-weight:800;line-height:1.15;letter-spacing:-.01em}
.qp-meta{display:flex;flex-wrap:wrap;gap:2mm 6mm;font-size:8.5pt;opacity:.92}
.qp-meta span{padding:1.2mm 3mm;border-radius:10mm;background:rgba(255,255,255,.16)}
.qp-parties{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin:7mm 0 2mm}
.qp-card{padding:4mm 5mm;border:.6pt solid #e2e8f0;border-radius:3mm;break-inside:avoid;page-break-inside:avoid}
.qp-label{margin-bottom:1.5mm;font-size:7.5pt;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--tpl-accent)}
.qp-strong{font-weight:600}
.qp-muted{color:#64748b}
.qp-small{font-size:8.5pt}
.qp-pre{white-space:pre-line}
.qp-section{margin-top:7mm}
.qp-section h2{margin:0 0 3mm;padding-bottom:1.5mm;border-bottom:1.2pt solid var(--tpl-accent);font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:12.5pt;font-weight:700;color:var(--tpl-primary);break-after:avoid;page-break-after:avoid}
.qp-section p{margin:0}
.qp-table{width:100%;border-collapse:collapse}
.qp-table thead{display:table-header-group}
.qp-table th{padding:2.4mm 3mm;font-size:7.5pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase;text-align:left;color:var(--tpl-primary);background:color-mix(in srgb,var(--tpl-accent) 9%,#ffffff);border-bottom:1pt solid color-mix(in srgb,var(--tpl-accent) 35%,#ffffff)}
.qp-table td{padding:3mm;border-bottom:.6pt solid #e2e8f0;vertical-align:top}
.qp-table tr{break-inside:avoid;page-break-inside:avoid}
.qp-table .qp-num{text-align:right;white-space:nowrap}
.qp-totals{width:82mm;margin:4mm 0 0 auto;break-inside:avoid;page-break-inside:avoid}
.qp-row{display:flex;justify-content:space-between;gap:4mm;padding:1.8mm 0;border-bottom:.6pt solid #eef2f7}
.qp-discount span:last-child{color:#059669;font-weight:600}
.qp-total{display:flex;justify-content:space-between;align-items:center;gap:4mm;margin-top:3mm;padding:4mm 5mm;border-radius:2.5mm;color:#ffffff;background:var(--tpl-primary)}
.qp-total span{white-space:nowrap;font-size:8pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.qp-total strong{font-size:15pt;font-weight:800}
.qp-accept{break-inside:avoid;page-break-inside:avoid}
.qp-sigs{display:grid;grid-template-columns:1fr 1fr;gap:12mm;margin-top:14mm}
.qp-sig-line{height:0;margin-bottom:2mm;border-top:.4mm solid #94a3b8}
.qp-foot{margin-top:10mm;padding-top:4mm;border-top:.6pt solid #e2e8f0;font-size:8.5pt;color:#64748b;text-align:center}
.qp-foot:empty{display:none}
`;

/* ------------------------------------------------------------------ */
/* event-ticket                                                        */
/* ------------------------------------------------------------------ */

const EVENT_TICKET_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@500;600;700;800&family=JetBrains+Mono:wght@500;700")}<div class="tk">
  <div class="tk-main">
    <div class="tk-top">
      <div class="tk-org">
        {{#if logo_url}}<img class="tk-logo" src="{{logo_url}}" alt="Logo">{{else}}{{#if brand.has_logo}}<img class="tk-logo" src="{{brand.logo_url}}" alt="Logo">{{/if}}{{/if}}
        <span>{{default organizer_name brand.name}}</span>
      </div>
      <span class="tk-tier">{{default ticket_type "General Admission"}}</span>
    </div>
    <div class="tk-event">
      <h1>{{event_name}}</h1>
      {{#if tagline}}<p>{{tagline}}</p>{{/if}}
    </div>
    <div class="tk-grid">
      <div><div class="tk-k">Date</div><div class="tk-v">{{date event_date "full"}}</div></div>
      <div><div class="tk-k">Time</div><div class="tk-v">{{event_time}}</div></div>
      <div class="tk-wide"><div class="tk-k">Venue</div><div class="tk-v">{{venue_name}}</div>{{#if venue_address}}<div class="tk-sub">{{venue_address}}</div>{{/if}}</div>
    </div>
    <div class="tk-holder">
      <div><div class="tk-k">Attendee</div><div class="tk-v tk-name">{{attendee_name}}</div></div>
      {{#if seat}}<div><div class="tk-k">Seat</div><div class="tk-v">{{seat}}</div></div>{{/if}}
      {{#if gate}}<div><div class="tk-k">Gate</div><div class="tk-v">{{gate}}</div></div>{{/if}}
      {{#if order_number}}<div><div class="tk-k">Order</div><div class="tk-v">{{order_number}}</div></div>{{/if}}
    </div>
  </div>
  <div class="tk-perf" aria-hidden="true"></div>
  <div class="tk-stub">
    <div class="tk-stub-label">Admit one</div>
    {{qr ticket_code size=150 margin=1 ecl="Q"}}
    <div class="tk-code">{{ticket_code}}</div>
    <div class="tk-stub-note">{{default stub_note "Present at entry"}}</div>
  </div>
</div>
`;

const EVENT_TICKET_CSS = `${BRAND_VARS}@page{size:210mm 90mm;margin:0}
${PRINT_BASE}body{font-size:9pt;line-height:1.35}
.tk{display:flex;width:210mm;height:89.5mm;overflow:hidden;background:#ffffff;break-inside:avoid;page-break-inside:avoid}
.tk-main{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;gap:3.2mm;padding:6mm 7mm;color:#ffffff;background:radial-gradient(circle at 100% 0%,color-mix(in srgb,var(--tpl-accent) 70%,transparent) 0,transparent 55%),linear-gradient(135deg,var(--tpl-primary) 0%,color-mix(in srgb,var(--tpl-primary) 70%,#000000) 100%)}
.tk-top{display:flex;justify-content:space-between;align-items:center;gap:4mm}
.tk-org{display:flex;align-items:center;gap:2.5mm;min-width:0;font-size:8pt;font-weight:700;letter-spacing:.14em;text-transform:uppercase;opacity:.92}
.tk-logo{max-height:7mm;max-width:24mm;object-fit:contain;padding:.8mm 1.5mm;border-radius:1.2mm;background:#ffffff}
.tk-tier{flex:0 0 auto;padding:1.2mm 3mm;border-radius:10mm;font-size:7.5pt;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--tpl-primary);background:#ffffff}
.tk-event h1{margin:0;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:19pt;font-weight:800;line-height:1.08;letter-spacing:-.01em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tk-event p{margin:1mm 0 0;font-size:8.5pt;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tk-grid{display:grid;grid-template-columns:1.15fr 1fr 1.35fr;gap:3mm;padding:2.6mm 3.2mm;border-radius:2mm;background:rgba(255,255,255,.12)}
.tk-k{font-size:6.5pt;font-weight:700;letter-spacing:.14em;text-transform:uppercase;opacity:.75}
.tk-v{font-size:8.5pt;font-weight:700;line-height:1.25}
.tk-sub{font-size:7.5pt;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tk-holder{display:flex;gap:7mm;margin-top:auto}
.tk-name{font-size:11pt}
.tk-perf{position:relative;flex:0 0 0;border-left:.5mm dashed #cbd5e1}
.tk-perf::before,.tk-perf::after{content:"";position:absolute;left:-3.5mm;width:7mm;height:7mm;border-radius:50%;background:#ffffff}
.tk-perf::before{top:-3.5mm}
.tk-perf::after{bottom:-3.5mm}
.tk-stub{flex:0 0 56mm;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.8mm;padding:5mm;color:#0f172a;background:#ffffff}
.tk-stub-label{font-size:7pt;font-weight:800;letter-spacing:.22em;text-transform:uppercase;color:var(--tpl-accent)}
.tk-stub .rc-qr{width:40mm;height:40mm}
.tk-code{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:9pt;font-weight:700;letter-spacing:.08em;word-break:break-all;text-align:center}
.tk-stub-note{font-size:7pt;color:#64748b;text-align:center}
`;

/* ------------------------------------------------------------------ */
/* v1.1 (Batch 11): sample image helpers                               */
/* ------------------------------------------------------------------ */
/**
 * Encodes an SVG document as a data:image/svg+xml URI (same encoding as
 * svgDataUri in social-images.ts) so v1.1 sample data never needs network
 * access in previews, tests or the free browser tools.
 */
function docSvgDataUri(svg: string): string {
  const encoded = encodeURIComponent(svg.replace(/\s+/g, " ").trim())
    .replace(/'/g, "%27")
    .replace(/\(/g, "%28")
    .replace(/\)/g, "%29");
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}

function docAvatarSvg(initials: string, from: string, to: string): string {
  return docSvgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
      `<rect width="256" height="256" fill="url(#g)"/>` +
      `<text x="128" y="128" dy=".35em" text-anchor="middle" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="96" font-weight="700" fill="#ffffff">${initials}</text>` +
      `</svg>`
  );
}

const SAMPLE_HOUSE_EXTERIOR = docSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="640" viewBox="0 0 1200 640">` +
    `<defs>` +
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfdbfe"/><stop offset="1" stop-color="#eff6ff"/></linearGradient>` +
    `<linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86efac"/><stop offset="1" stop-color="#22c55e"/></linearGradient>` +
    `<linearGradient id="wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f8fafc"/><stop offset="1" stop-color="#e2e8f0"/></linearGradient>` +
    `</defs>` +
    `<rect width="1200" height="640" fill="url(#sky)"/>` +
    `<circle cx="1010" cy="120" r="56" fill="#fde68a"/>` +
    `<rect y="470" width="1200" height="170" fill="url(#lawn)"/>` +
    `<path d="M250 300 L600 110 L950 300 Z" fill="#334155"/>` +
    `<rect x="290" y="295" width="620" height="210" fill="url(#wall)"/>` +
    `<rect x="560" y="370" width="80" height="135" rx="6" fill="#7c2d12"/>` +
    `<rect x="340" y="340" width="150" height="100" rx="6" fill="#93c5fd" stroke="#475569" stroke-width="8"/>` +
    `<rect x="710" y="340" width="150" height="100" rx="6" fill="#93c5fd" stroke="#475569" stroke-width="8"/>` +
    `<rect x="955" y="390" width="160" height="115" fill="#e2e8f0"/><rect x="975" y="420" width="120" height="85" fill="#64748b"/>` +
    `<circle cx="150" cy="430" r="70" fill="#16a34a"/><rect x="142" y="460" width="16" height="60" fill="#78350f"/>` +
    `<path d="M520 505 L680 505 L760 640 L440 640 Z" fill="#e7e5e4"/>` +
    `</svg>`
);

const SAMPLE_HOUSE_LIVING = docSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">` +
    `<rect width="800" height="520" fill="#f5f5f4"/>` +
    `<rect y="380" width="800" height="140" fill="#d6d3d1"/>` +
    `<rect x="470" y="70" width="250" height="210" rx="8" fill="#bae6fd" stroke="#78716c" stroke-width="10"/>` +
    `<rect x="90" y="270" width="330" height="120" rx="22" fill="#4f46e5"/>` +
    `<rect x="110" y="225" width="290" height="70" rx="20" fill="#6366f1"/>` +
    `<rect x="470" y="330" width="210" height="16" rx="8" fill="#78350f"/>` +
    `<rect x="490" y="346" width="12" height="50" fill="#78350f"/><rect x="648" y="346" width="12" height="50" fill="#78350f"/>` +
    `<circle cx="150" cy="120" r="40" fill="#fbbf24" opacity=".85"/>` +
    `</svg>`
);

const SAMPLE_HOUSE_KITCHEN = docSvgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">` +
    `<rect width="800" height="520" fill="#fafaf9"/>` +
    `<rect y="300" width="800" height="220" fill="#e7e5e4"/>` +
    `<rect x="60" y="80" width="680" height="110" rx="6" fill="#e2e8f0" stroke="#94a3b8" stroke-width="4"/>` +
    `<rect x="60" y="250" width="680" height="150" rx="6" fill="#334155"/>` +
    `<rect x="60" y="240" width="680" height="18" rx="4" fill="#cbd5e1"/>` +
    `<rect x="300" y="110" width="200" height="60" rx="6" fill="#94a3b8"/>` +
    `<circle cx="160" cy="330" r="10" fill="#cbd5e1"/><circle cx="400" cy="330" r="10" fill="#cbd5e1"/><circle cx="640" cy="330" r="10" fill="#cbd5e1"/>` +
    `</svg>`
);

const SAMPLE_AGENT_PHOTO = docAvatarSvg("RS", "#0f766e", "#22d3ee");

/* ------------------------------------------------------------------ */
/* invoice-minimal-eu (v1.1)                                           */
/* ------------------------------------------------------------------ */
const INVOICE_MINIMAL_EU_HTML = `${fontLinks("family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500")}<div class="eu">
  <header class="eu-head">
    <div class="eu-seller">
      {{#if logo_url}}<img class="eu-logo" src="{{logo_url}}" alt="Logo">{{else}}{{#if brand.has_logo}}<img class="eu-logo" src="{{brand.logo_url}}" alt="Logo">{{/if}}{{/if}}
      <div class="eu-seller-name">{{default seller.name brand.name}}</div>
      {{#if seller.address}}<div class="eu-muted eu-pre">{{seller.address}}</div>{{/if}}
      <div class="eu-muted">{{default labels.vat_id "VAT ID"}}: <span class="eu-mono">{{seller.vat_id}}</span></div>
      {{#if seller.registration}}<div class="eu-muted">{{seller.registration}}</div>{{/if}}
      {{#if seller.email}}<div class="eu-muted">{{seller.email}}</div>{{/if}}
    </div>
    <div class="eu-title">
      <h1>{{default labels.invoice "Invoice"}}</h1>
      <dl class="eu-facts">
        <div><dt>{{default labels.invoice_number "Invoice number"}}</dt><dd class="eu-mono">{{invoice_number}}</dd></div>
        <div><dt>{{default labels.issue_date "Issue date"}}</dt><dd>{{date issue_date "long" locale=locale}}</dd></div>
        {{#if supply_date}}<div><dt>{{default labels.supply_date "Date of supply"}}</dt><dd>{{date supply_date "long" locale=locale}}</dd></div>{{/if}}
        <div><dt>{{default labels.due_date "Due date"}}</dt><dd>{{date due_date "long" locale=locale}}</dd></div>
      </dl>
    </div>
  </header>
  <section class="eu-parties">
    <div class="eu-party">
      <div class="eu-label">{{default labels.bill_to "Bill to"}}</div>
      <div class="eu-strong">{{buyer.name}}</div>
      {{#if buyer.address}}<div class="eu-pre">{{buyer.address}}</div>{{/if}}
      {{#if buyer.vat_id}}<div class="eu-muted">{{default labels.vat_id "VAT ID"}}: <span class="eu-mono">{{buyer.vat_id}}</span></div>{{/if}}
    </div>
    {{#if payment_reference}}<div class="eu-party eu-ref">
      <div class="eu-label">{{default labels.payment_reference "Payment reference"}}</div>
      <div class="eu-mono eu-strong">{{payment_reference}}</div>
    </div>{{/if}}
  </section>
  <table class="eu-table">
    <thead>
      <tr>
        <th class="eu-col-desc">{{default labels.description "Description"}}</th>
        <th class="eu-num">{{default labels.quantity "Qty"}}</th>
        <th class="eu-num">{{default labels.unit_price "Unit price"}}</th>
        <th class="eu-num">{{default labels.amount "Net amount"}}</th>
      </tr>
    </thead>
    <tbody>
      {{#each items}}<tr>
        <td class="eu-col-desc">{{description}}</td>
        <td class="eu-num">{{number quantity locale=../locale}}{{#if unit}} {{unit}}{{/if}}</td>
        <td class="eu-num">{{currency unit_price ../currency_code locale=../locale}}</td>
        <td class="eu-num eu-strong">{{currency amount ../currency_code locale=../locale}}</td>
      </tr>{{/each}}
    </tbody>
  </table>
  <section class="eu-bottom">
    <div class="eu-pay">
      {{#if reverse_charge}}<div class="eu-rc"><strong>{{default labels.reverse_charge "Reverse charge"}}</strong><span>{{default reverse_charge_text "VAT to be accounted for by the recipient (reverse charge, Article 196 of Council Directive 2006/112/EC)."}}</span></div>{{/if}}
      <div class="eu-bank">
        <div class="eu-label">{{default labels.bank_details "Bank details"}}</div>
        <dl>
          <div><dt>{{default labels.account_holder "Account holder"}}</dt><dd>{{default bank.account_holder seller.name}}</dd></div>
          <div><dt>IBAN</dt><dd class="eu-mono">{{bank.iban}}</dd></div>
          <div><dt>BIC</dt><dd class="eu-mono">{{bank.bic}}</dd></div>
          {{#if bank.bank_name}}<div><dt>{{default labels.bank "Bank"}}</dt><dd>{{bank.bank_name}}</dd></div>{{/if}}
        </dl>
      </div>
      {{#if notes}}<div class="eu-notes eu-pre">{{notes}}</div>{{/if}}
    </div>
    <div class="eu-totals">
      <div class="eu-row"><span>{{default labels.subtotal "Net total"}}</span><span>{{currency subtotal currency_code locale=locale}}</span></div>
      <div class="eu-row"><span>{{#if reverse_charge}}{{default labels.vat "VAT"}} (0%){{else}}{{default labels.vat "VAT"}} ({{number vat_rate locale=locale}}%){{/if}}</span><span>{{currency vat_amount currency_code locale=locale}}</span></div>
      <div class="eu-total"><span>{{default labels.total "Total due"}}</span><strong>{{currency total currency_code locale=locale}}</strong></div>
    </div>
  </section>
  <footer class="eu-foot">{{default footer_text brand.footer_text}}</footer>
</div>
`;
const INVOICE_MINIMAL_EU_CSS = `${BRAND_VARS}@page{size:A4;margin:16mm 16mm 18mm}
${PRINT_BASE}body{font-size:9.3pt;line-height:1.5}
@media screen{.eu{max-width:210mm;margin:0 auto;padding:16mm}}
.eu-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12mm;padding-bottom:8mm;border-bottom:.8pt solid #0f172a}
.eu-seller{min-width:0;max-width:92mm}
.eu-logo{max-height:13mm;max-width:40mm;object-fit:contain;margin-bottom:3mm}
.eu-seller-name{font-size:12.5pt;font-weight:700;color:var(--tpl-primary)}
.eu-title{text-align:right;flex:0 0 auto}
.eu-title h1{margin:0 0 4mm;font-size:24pt;font-weight:700;letter-spacing:-.01em;color:var(--tpl-primary)}
.eu-facts{margin:0;display:grid;gap:1.4mm}
.eu-facts div{display:flex;justify-content:flex-end;gap:5mm}
.eu-facts dt{color:#64748b}
.eu-facts dd{margin:0;min-width:34mm;font-weight:600}
.eu-mono{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.92em;letter-spacing:.01em}
.eu-muted{color:#64748b}
.eu-strong{font-weight:600}
.eu-pre{white-space:pre-line}
.eu-parties{display:flex;justify-content:space-between;gap:10mm;margin:8mm 0 7mm}
.eu-party{max-width:95mm}
.eu-ref{text-align:right}
.eu-label{margin-bottom:1.5mm;font-size:7.3pt;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--tpl-accent)}
.eu-table{width:100%;border-collapse:collapse}
.eu-table thead{display:table-header-group}
.eu-table th{padding:2.2mm 2.5mm;border-top:.8pt solid #0f172a;border-bottom:.8pt solid #0f172a;font-size:7.3pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase;text-align:left;color:#0f172a}
.eu-table td{padding:2.8mm 2.5mm;border-bottom:.5pt solid #e2e8f0;vertical-align:top}
.eu-table tr{break-inside:avoid;page-break-inside:avoid}
.eu-table .eu-num{text-align:right;white-space:nowrap}
.eu-col-desc{width:54%}
.eu-bottom{display:flex;justify-content:space-between;align-items:flex-start;gap:10mm;margin-top:7mm;break-inside:avoid;page-break-inside:avoid}
.eu-pay{flex:1;min-width:0;display:flex;flex-direction:column;gap:4mm}
.eu-rc{display:flex;flex-direction:column;gap:1mm;padding:3mm 4mm;border-left:1.2mm solid var(--tpl-accent);background:color-mix(in srgb,var(--tpl-accent) 7%,#ffffff);font-size:8.5pt}
.eu-rc strong{font-size:7.5pt;letter-spacing:.08em;text-transform:uppercase;color:var(--tpl-accent)}
.eu-bank dl{margin:0;display:grid;gap:1.2mm}
.eu-bank dl div{display:grid;grid-template-columns:30mm 1fr;gap:3mm}
.eu-bank dt{color:#64748b}
.eu-bank dd{margin:0;font-weight:500}
.eu-notes{font-size:8.5pt;color:#475569}
.eu-totals{width:74mm;flex:0 0 auto}
.eu-row{display:flex;justify-content:space-between;gap:4mm;padding:1.8mm 0;border-bottom:.5pt solid #e2e8f0}
.eu-total{display:flex;justify-content:space-between;align-items:baseline;gap:4mm;margin-top:2mm;padding:3mm 0;border-top:1.2pt solid #0f172a}
.eu-total span{font-size:8pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.eu-total strong{font-size:15pt;font-weight:700;color:var(--tpl-primary)}
.eu-foot{margin-top:12mm;padding-top:3.5mm;border-top:.5pt solid #e2e8f0;font-size:8pt;color:#64748b;text-align:center}
.eu-foot:empty{display:none}
`;

/* ------------------------------------------------------------------ */
/* property-brochure (v1.1)                                            */
/* ------------------------------------------------------------------ */
const PROPERTY_BROCHURE_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700")}<div class="pr">
  <section class="pr-hero">
    {{#if hero_image_url}}<img class="pr-hero-img" src="{{hero_image_url}}" alt="">{{/if}}
    <div class="pr-hero-top">
      <div class="pr-agency">{{#if logo_url}}<img src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img src="{{brand.logo_url}}" alt="">{{else}}<span>{{default agency_name brand.name}}</span>{{/if}}{{/if}}</div>
      <span class="pr-status">{{default status_label "For sale"}}</span>
    </div>
    <div class="pr-price">{{default currency_symbol "$"}}{{number price 0}}{{#if price_suffix}}<small>{{price_suffix}}</small>{{/if}}</div>
  </section>
  <section class="pr-intro">
    <h1>{{title}}</h1>
    <p class="pr-address">{{address}}</p>
  </section>
  <section class="pr-stats">
    <div><strong>{{number beds}}</strong><span>{{default beds_label "Bedrooms"}}</span></div>
    <div><strong>{{number baths}}</strong><span>{{default baths_label "Bathrooms"}}</span></div>
    <div><strong>{{number sqft}}</strong><span>{{default area_unit "sq ft"}}</span></div>
    {{#if year_built}}<div><strong>{{year_built}}</strong><span>{{default year_label "Built"}}</span></div>{{/if}}
  </section>
  <section class="pr-body">
    <div class="pr-main">
      {{#if description}}<p class="pr-desc">{{description}}</p>{{/if}}
      {{#if gallery}}<div class="pr-gallery">{{#each gallery}}<figure>{{#if image_url}}<img src="{{image_url}}" alt="">{{/if}}{{#if caption}}<figcaption>{{caption}}</figcaption>{{/if}}</figure>{{/each}}</div>{{/if}}
      {{#if highlights}}<div class="pr-hl"><h2>{{default highlights_title "Highlights"}}</h2><ul>{{#each highlights}}<li>{{this}}</li>{{/each}}</ul></div>{{/if}}
    </div>
    <aside class="pr-side">
      <div class="pr-agent">
        <div class="pr-agent-photo">{{#if agent.photo_url}}<img src="{{agent.photo_url}}" alt="">{{/if}}</div>
        <div class="pr-agent-name">{{agent.name}}</div>
        {{#if agent.title}}<div class="pr-muted">{{agent.title}}</div>{{/if}}
        <div class="pr-contact">
          {{#if agent.phone}}<div>{{agent.phone}}</div>{{/if}}
          {{#if agent.email}}<div>{{agent.email}}</div>{{/if}}
        </div>
      </div>
      {{#if listing_url}}<div class="pr-qr">{{qr listing_url size=110 margin=1}}<span>{{default qr_label "Scan for photos, floor plans and viewings"}}</span></div>{{/if}}
    </aside>
  </section>
  <footer class="pr-foot">{{default footer_text brand.footer_text}}</footer>
</div>
`;
const PROPERTY_BROCHURE_CSS = `${BRAND_VARS}@page{size:A4;margin:0}
${PRINT_BASE}body{font-size:9.5pt;line-height:1.5}
.pr{width:210mm;min-height:296mm;padding:0 0 10mm;break-inside:avoid;page-break-inside:avoid}
.pr-hero{position:relative;height:96mm;overflow:hidden;background:linear-gradient(135deg,var(--tpl-primary),color-mix(in srgb,var(--tpl-primary) 60%,var(--tpl-accent)))}
.pr-hero-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pr-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(15,23,42,.45) 0%,rgba(15,23,42,0) 38%,rgba(15,23,42,0) 62%,rgba(15,23,42,.55) 100%)}
.pr-hero-top{position:absolute;z-index:1;top:8mm;left:12mm;right:12mm;display:flex;justify-content:space-between;align-items:center;gap:6mm}
.pr-agency{padding:2mm 4mm;border-radius:2mm;font-size:10pt;font-weight:800;letter-spacing:.02em;color:var(--tpl-primary);background:#ffffff}
.pr-agency img{max-height:9mm;max-width:40mm;object-fit:contain}
.pr-status{padding:1.8mm 4.5mm;border-radius:10mm;font-size:8pt;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#ffffff;background:var(--tpl-accent)}
.pr-price{position:absolute;z-index:1;left:12mm;bottom:8mm;padding:3mm 6mm;border-radius:3mm;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:22pt;font-weight:800;letter-spacing:-.01em;color:var(--tpl-primary);background:#ffffff;box-shadow:0 2mm 6mm rgba(15,23,42,.25)}
.pr-price small{margin-left:1.5mm;font-size:10pt;font-weight:600;color:#64748b}
.pr-intro{padding:8mm 12mm 0}
.pr-intro h1{margin:0;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:20pt;font-weight:800;line-height:1.15;letter-spacing:-.015em;color:var(--tpl-primary)}
.pr-address{margin:1.5mm 0 0;font-size:10.5pt;color:#475569}
.pr-stats{display:flex;margin:6mm 12mm 0;border:.6pt solid #e2e8f0;border-radius:3mm;overflow:hidden}
.pr-stats div{flex:1;display:flex;flex-direction:column;align-items:center;gap:.5mm;padding:3.5mm 2mm;border-right:.6pt solid #e2e8f0}
.pr-stats div:last-child{border-right:0}
.pr-stats strong{font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:15pt;font-weight:800;color:var(--tpl-primary)}
.pr-stats span{font-size:7.5pt;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#64748b}
.pr-body{display:grid;grid-template-columns:1fr 54mm;gap:8mm;padding:6mm 12mm 0}
.pr-main{min-width:0;display:flex;flex-direction:column;gap:5mm}
.pr-desc{margin:0;color:#334155}
.pr-gallery{display:grid;grid-template-columns:1fr 1fr;gap:3mm}
.pr-gallery figure{margin:0;display:flex;flex-direction:column;gap:1.5mm}
.pr-gallery figure:nth-child(n+3){display:none}
.pr-gallery img{width:100%;height:36mm;object-fit:cover;border-radius:2.5mm;background:#f1f5f9}
.pr-gallery figcaption{font-size:8pt;color:#64748b}
.pr-hl h2{margin:0 0 2mm;font-size:8pt;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--tpl-accent)}
.pr-hl ul{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:1.6mm 5mm}
.pr-hl li{position:relative;padding-left:5mm;font-size:9pt}
.pr-hl li::before{content:"";position:absolute;left:0;top:1.6mm;width:2.2mm;height:2.2mm;border-radius:50%;background:var(--tpl-accent)}
.pr-side{display:flex;flex-direction:column;gap:5mm}
.pr-agent{display:flex;flex-direction:column;align-items:center;text-align:center;padding:5mm 4mm;border-radius:3mm;background:color-mix(in srgb,var(--tpl-accent) 7%,#ffffff)}
.pr-agent-photo{width:22mm;height:22mm;border-radius:50%;overflow:hidden;background:#e2e8f0;border:1mm solid #ffffff}
.pr-agent-photo img{width:100%;height:100%;object-fit:cover}
.pr-agent-name{margin-top:2.5mm;font-size:11pt;font-weight:700;color:var(--tpl-primary)}
.pr-muted{color:#64748b;font-size:8.5pt}
.pr-contact{margin-top:2.5mm;display:flex;flex-direction:column;gap:.8mm;font-size:8pt;font-weight:600;overflow-wrap:anywhere}
.pr-qr{display:flex;flex-direction:column;align-items:center;gap:2mm;text-align:center;font-size:7.5pt;color:#64748b}
.pr-qr .rc-qr{width:30mm;height:30mm}
.pr-foot{margin:8mm 12mm 0;padding-top:3mm;border-top:.6pt solid #e2e8f0;font-size:7.5pt;color:#94a3b8;text-align:center}
.pr-foot:empty{display:none}
`;

/* ------------------------------------------------------------------ */
/* weekly-report (v1.1)                                                */
/* ------------------------------------------------------------------ */
const WEEKLY_REPORT_HTML = `${fontLinks("family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700")}<div class="wr">
  <header class="wr-head">
    <div class="wr-brand">
      {{#if logo_url}}<img class="wr-logo" src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img class="wr-logo" src="{{brand.logo_url}}" alt="">{{/if}}{{/if}}
      <span>{{default company_name brand.name}}</span>
    </div>
    <div class="wr-period">{{default period_label "Weekly report"}} &middot; {{date period_start "medium"}} - {{date period_end "medium"}}</div>
  </header>
  <section class="wr-title">
    <h1>{{report_title}}</h1>
    {{#if prepared_by}}<div class="wr-by">{{default prepared_by_label "Prepared by"}} {{prepared_by}}</div>{{/if}}
    {{#if summary}}<p class="wr-summary">{{summary}}</p>{{/if}}
  </section>
  <section class="wr-kpis">
    {{#each metrics}}<div class="wr-kpi">
      <div class="wr-kpi-label">{{label}}</div>
      <div class="wr-kpi-value">{{value}}</div>
      <div class="wr-kpi-foot"><span class="wr-delta {{#if positive}}wr-up{{else}}wr-down{{/if}}">{{#if positive}}&#9650;{{else}}&#9660;{{/if}} {{delta}}</span>{{#if note}}<span class="wr-kpi-note">{{note}}</span>{{/if}}</div>
    </div>{{/each}}
  </section>
  {{#if chart_bars}}<section class="wr-chart">
    <div class="wr-section-head"><h2>{{default chart_title "Performance"}}</h2>{{#if chart_caption}}<span>{{chart_caption}}</span>{{/if}}</div>
    <div class="wr-bars">
      {{#each chart_bars}}<div class="wr-bar-row">
        <div class="wr-bar-label">{{label}}</div>
        <div class="wr-bar-track"><div class="wr-bar-fill" style="width:{{percent}}%"></div></div>
        <div class="wr-bar-value">{{value_label}}</div>
      </div>{{/each}}
    </div>
  </section>{{/if}}
  <section class="wr-cols">
    <div class="wr-col wr-wins">
      <h2>{{default wins_title "Key wins"}}</h2>
      <ul>{{#each wins}}<li>{{this}}</li>{{/each}}</ul>
    </div>
    <div class="wr-col wr-next">
      <h2>{{default priorities_title "Next week priorities"}}</h2>
      <ol>{{#each priorities}}<li><span class="wr-n">{{@number}}</span><span>{{this}}</span></li>{{/each}}</ol>
    </div>
  </section>
  {{#if risks}}<section class="wr-risks"><h2>{{default risks_title "Risks and blockers"}}</h2><ul>{{#each risks}}<li>{{this}}</li>{{/each}}</ul></section>{{/if}}
  <footer class="wr-foot">{{default footer_text brand.footer_text}}</footer>
</div>
`;
const WEEKLY_REPORT_CSS = `${BRAND_VARS}@page{size:A4;margin:14mm 14mm 16mm}
${PRINT_BASE}body{font-size:9.5pt;line-height:1.5}
@media screen{.wr{max-width:210mm;margin:0 auto;padding:14mm}}
.wr-head{display:flex;justify-content:space-between;align-items:center;gap:6mm;padding-bottom:4mm;border-bottom:.6pt solid #e2e8f0;font-size:8.5pt}
.wr-brand{display:flex;align-items:center;gap:3mm;font-weight:700;color:var(--tpl-primary)}
.wr-logo{max-height:9mm;max-width:32mm;object-fit:contain}
.wr-period{font-weight:600;color:#64748b}
.wr-title{margin:7mm 0 6mm}
.wr-title h1{margin:0;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:22pt;font-weight:800;line-height:1.12;letter-spacing:-.015em;color:var(--tpl-primary)}
.wr-by{margin-top:1.5mm;font-size:8.5pt;color:#64748b}
.wr-summary{margin:3.5mm 0 0;padding:3.5mm 4.5mm;border-left:1.2mm solid var(--tpl-accent);border-radius:0 2mm 2mm 0;background:color-mix(in srgb,var(--tpl-accent) 6%,#ffffff);color:#334155}
.wr-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:3.5mm}
.wr-kpi{display:flex;flex-direction:column;gap:1.4mm;padding:4mm;border:.6pt solid #e2e8f0;border-radius:3mm;background:#ffffff;break-inside:avoid;page-break-inside:avoid}
.wr-kpi-label{font-size:7.3pt;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#64748b}
.wr-kpi-value{font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:17pt;font-weight:800;line-height:1.1;color:var(--tpl-primary)}
.wr-kpi-foot{display:flex;flex-wrap:wrap;align-items:center;gap:1.5mm;font-size:7.5pt}
.wr-delta{padding:.6mm 2mm;border-radius:10mm;font-weight:700;white-space:nowrap}
.wr-up{color:#047857;background:#ecfdf5}
.wr-down{color:#b91c1c;background:#fef2f2}
.wr-kpi-note{color:#94a3b8}
.wr-chart{margin-top:7mm;padding:5mm;border:.6pt solid #e2e8f0;border-radius:3mm;break-inside:avoid;page-break-inside:avoid}
.wr-section-head{display:flex;justify-content:space-between;align-items:baseline;gap:4mm;margin-bottom:3.5mm}
.wr-section-head span{font-size:8pt;color:#94a3b8}
.wr h2{margin:0;font-family:"Plus Jakarta Sans",var(--tpl-font);font-size:11pt;font-weight:700;color:var(--tpl-primary)}
.wr-bars{display:flex;flex-direction:column;gap:2.4mm}
.wr-bar-row{display:grid;grid-template-columns:34mm 1fr 22mm;align-items:center;gap:3mm}
.wr-bar-label{font-size:8.5pt;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wr-bar-track{height:5mm;border-radius:10mm;background:#f1f5f9;overflow:hidden}
.wr-bar-fill{height:100%;max-width:100%;border-radius:10mm;background:linear-gradient(90deg,var(--tpl-accent),color-mix(in srgb,var(--tpl-accent) 55%,var(--tpl-primary)))}
.wr-bar-value{font-size:8.5pt;font-weight:700;text-align:right;color:var(--tpl-primary)}
.wr-cols{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:6mm}
.wr-col{padding:5mm;border-radius:3mm;break-inside:avoid;page-break-inside:avoid}
.wr-wins{background:#f0fdf4}
.wr-next{background:color-mix(in srgb,var(--tpl-accent) 6%,#ffffff)}
.wr-col h2{margin-bottom:3mm}
.wr-col ul,.wr-col ol,.wr-risks ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:2mm}
.wr-wins li,.wr-risks li{position:relative;padding-left:5.5mm}
.wr-wins li::before{content:"";position:absolute;left:0;top:1.1mm;width:2.6mm;height:1.5mm;border-left:.5mm solid #059669;border-bottom:.5mm solid #059669;transform:rotate(-45deg)}
.wr-next li{display:flex;gap:2.5mm}
.wr-n{flex:0 0 5mm;height:5mm;display:flex;align-items:center;justify-content:center;border-radius:1.2mm;font-size:7.5pt;font-weight:800;color:#ffffff;background:var(--tpl-accent)}
.wr-risks{margin-top:5mm;padding:4mm 5mm;border:.6pt solid #fecaca;border-radius:3mm;background:#fffbfb;break-inside:avoid;page-break-inside:avoid}
.wr-risks h2{margin-bottom:2.5mm;color:#b91c1c}
.wr-risks li::before{content:"!";position:absolute;left:0;top:0;width:3.6mm;height:3.6mm;display:flex;align-items:center;justify-content:center;border-radius:50%;font-size:6.5pt;font-weight:800;color:#ffffff;background:#ef4444}
.wr-foot{margin-top:8mm;padding-top:3mm;border-top:.6pt solid #e2e8f0;font-size:8pt;color:#94a3b8;text-align:center}
.wr-foot:empty{display:none}
`;

/* ------------------------------------------------------------------ */
/* receipt-payment (v1.1)                                              */
/* ------------------------------------------------------------------ */
const RECEIPT_PAYMENT_HTML = `${fontLinks("family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700")}<div class="rp">
  <header class="rp-head">
    <div class="rp-brand">
      {{#if logo_url}}<img class="rp-logo" src="{{logo_url}}" alt="">{{else}}{{#if brand.has_logo}}<img class="rp-logo" src="{{brand.logo_url}}" alt="">{{/if}}{{/if}}
      <div class="rp-company">{{default company_name brand.name}}</div>
      {{#if company_address}}<div class="rp-muted rp-pre">{{company_address}}</div>{{/if}}
    </div>
    <div class="rp-stamp"><span>{{default stamp_text "Paid"}}</span></div>
  </header>
  <section class="rp-amount">
    <div class="rp-label">{{default amount_label "Amount paid"}}</div>
    <div class="rp-big">{{currency total_paid currency_code}}</div>
    <div class="rp-muted">{{date paid_at "datetime"}}</div>
  </section>
  <dl class="rp-meta">
    <div><dt>{{default receipt_label "Receipt"}}</dt><dd class="rp-mono">{{receipt_number}}</dd></div>
    <div><dt>{{default method_label "Payment method"}}</dt><dd>{{payment_method}}</dd></div>
    {{#if transaction_id}}<div><dt>{{default transaction_label "Transaction ID"}}</dt><dd class="rp-mono">{{transaction_id}}</dd></div>{{/if}}
    {{#if customer.name}}<div><dt>{{default customer_label "Billed to"}}</dt><dd>{{customer.name}}{{#if customer.email}}<br><span class="rp-muted">{{customer.email}}</span>{{/if}}</dd></div>{{/if}}
  </dl>
  <table class="rp-table">
    <thead><tr><th>{{default item_label "Item"}}</th><th class="rp-num">{{default qty_label "Qty"}}</th><th class="rp-num">{{default line_total_label "Amount"}}</th></tr></thead>
    <tbody>
      {{#each items}}<tr>
        <td><div class="rp-strong">{{description}}</div>{{#if unit_price}}<div class="rp-muted rp-small">{{currency unit_price ../currency_code}} each</div>{{/if}}</td>
        <td class="rp-num">{{number quantity}}</td>
        <td class="rp-num rp-strong">{{currency amount ../currency_code}}</td>
      </tr>{{/each}}
    </tbody>
  </table>
  <section class="rp-totals">
    {{#if subtotal}}<div class="rp-row"><span>{{default subtotal_label "Subtotal"}}</span><span>{{currency subtotal currency_code}}</span></div>{{/if}}
    {{#if discount}}<div class="rp-row"><span>{{default discount_label "Discount"}}</span><span>-{{currency discount currency_code}}</span></div>{{/if}}
    {{#if tax}}<div class="rp-row"><span>{{default tax_label "Tax"}}</span><span>{{currency tax currency_code}}</span></div>{{/if}}
    <div class="rp-total"><span>{{default total_label "Total paid"}}</span><strong>{{currency total_paid currency_code}}</strong></div>
  </section>
  <footer class="rp-foot">
    {{#if support_email}}<div>{{default support_text "Questions about this receipt? Contact"}} <strong>{{support_email}}</strong></div>{{/if}}
    <div class="rp-muted">{{default footer_text brand.footer_text}}</div>
  </footer>
</div>
`;
const RECEIPT_PAYMENT_CSS = `${BRAND_VARS}@page{size:A5;margin:10mm 10mm 12mm}
${PRINT_BASE}body{font-size:8.8pt;line-height:1.5}
@media screen{.rp{max-width:148mm;margin:0 auto;padding:10mm}}
.rp-head{display:flex;justify-content:space-between;align-items:flex-start;gap:6mm}
.rp-brand{min-width:0}
.rp-logo{max-height:10mm;max-width:34mm;object-fit:contain;margin-bottom:2mm}
.rp-company{font-size:11pt;font-weight:800;color:var(--tpl-primary)}
.rp-muted{color:#64748b}
.rp-pre{white-space:pre-line}
.rp-small{font-size:7.8pt}
.rp-strong{font-weight:600}
.rp-mono{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.92em}
.rp-stamp{flex:0 0 auto;transform:rotate(-8deg);margin:1mm 2mm 0 0;padding:2.2mm 5mm;border:.8mm solid #059669;border-radius:2mm;outline:.3mm solid #059669;outline-offset:.8mm}
.rp-stamp span{font-size:15pt;font-weight:800;letter-spacing:.22em;text-transform:uppercase;color:#059669}
.rp-amount{margin:7mm 0 5mm;padding:5mm;border-radius:3mm;text-align:center;background:color-mix(in srgb,var(--tpl-accent) 7%,#ffffff)}
.rp-label{font-size:7.3pt;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--tpl-accent)}
.rp-big{margin:1mm 0;font-size:24pt;font-weight:800;letter-spacing:-.01em;color:var(--tpl-primary)}
.rp-meta{margin:0 0 5mm;display:grid;grid-template-columns:1fr 1fr;gap:3mm 6mm}
.rp-meta div{min-width:0}
.rp-meta dt{font-size:7.3pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8}
.rp-meta dd{margin:.5mm 0 0;font-weight:600;word-break:break-word}
.rp-table{width:100%;border-collapse:collapse}
.rp-table th{padding:2mm 0;border-bottom:.6pt solid #cbd5e1;font-size:7.3pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase;text-align:left;color:#64748b}
.rp-table td{padding:2.4mm 0;border-bottom:.4pt dashed #e2e8f0;vertical-align:top}
.rp-table tr{break-inside:avoid;page-break-inside:avoid}
.rp-table .rp-num{text-align:right;white-space:nowrap;padding-left:3mm}
.rp-totals{margin:3mm 0 0 auto;width:62mm;break-inside:avoid;page-break-inside:avoid}
.rp-row{display:flex;justify-content:space-between;gap:3mm;padding:1.3mm 0;color:#475569}
.rp-total{display:flex;justify-content:space-between;align-items:baseline;gap:3mm;margin-top:1.5mm;padding-top:2mm;border-top:.8pt solid var(--tpl-primary)}
.rp-total span{font-size:7.5pt;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.rp-total strong{font-size:13pt;font-weight:800;color:var(--tpl-primary)}
.rp-foot{margin-top:8mm;padding-top:3.5mm;border-top:.6pt solid #e2e8f0;display:flex;flex-direction:column;gap:1mm;font-size:7.8pt;text-align:center}
.rp-foot .rp-muted:empty{display:none}
`;
/* ------------------------------------------------------------------ */
/* Registry export                                                     */
/* ------------------------------------------------------------------ */

export const PDF_DOCUMENT_TEMPLATE_SPECS: readonly BuiltinTemplateSpec[] = [
  {
    slug: "invoice-modern",
    name: "Modern Invoice",
    description:
      "Clean A4 invoice with logo header, bill-to block, itemized table, discount and tax rows, a bold total-due badge, payment notes and a scan-to-pay QR code.",
    category: "invoices",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: INVOICE_MODERN_HTML,
    css: INVOICE_MODERN_CSS,
    sample_data: {
      company_name: "Northwind Studio",
      company_address: "221 Market Street, Suite 400\nSan Francisco, CA 94105",
      company_email: "billing@northwind.studio",
      company_tax_id: "US 94-3172245",
      logo_url: "",
      invoice_number: "INV-2026-0142",
      issue_date: "2026-12-01",
      due_date: "2026-12-31",
      po_number: "PO-88213",
      currency_code: "USD",
      client: {
        name: "Ava Thompson",
        company: "Lumen Analytics Inc.",
        address: "88 Harbor Way\nBoston, MA 02110",
        email: "ap@lumenanalytics.com"
      },
      items: [
        { description: "Brand identity system", details: "Logo suite, color palette and typography guidelines", quantity: 1, unit_price: 4800, amount: 4800 },
        { description: "Marketing website design", details: "8 responsive page designs in Figma", quantity: 8, unit_price: 650, amount: 5200 },
        { description: "Frontend development", details: "Next.js build, CMS integration and QA (hours)", quantity: 42, unit_price: 120, amount: 5040 },
        { description: "Hosting and maintenance", details: "Monthly retainer, December 2026", quantity: 1, unit_price: 350, amount: 350 }
      ],
      subtotal: 15390,
      discount: 390,
      discount_label: "Loyalty discount",
      tax_label: "Sales tax",
      tax_rate: 8.5,
      tax: 1275,
      total: 16275,
      payment_notes: "Payment due within 30 days.\nACH: Northwind Studio LLC, routing 121000358, account 4471009218.",
      payment_url: "https://pay.northwind.studio/i/INV-2026-0142",
      footer_text: "Thank you for your business!"
    },
    field_hints: {
      company_name: { title: "Company name", description: "Falls back to the Brand Kit name when empty." },
      company_address: { widget: "textarea" },
      logo_url: { title: "Logo URL", description: "HTTPS or data:image URL. Falls back to the Brand Kit logo when empty." },
      invoice_number: { title: "Invoice number" },
      currency_code: { title: "Currency code", description: "ISO 4217 code such as USD, EUR, GBP or INR." },
      po_number: { title: "PO number" },
      items: { title: "Line items", minItems: 1 },
      "items[].description": { title: "Description", widget: "text" },
      "items[].details": { title: "Details", widget: "text" },
      "items[].quantity": { title: "Quantity", minimum: 0 },
      "items[].unit_price": { title: "Unit price" },
      "items[].amount": { title: "Line amount", description: "Quantity x unit price." },
      tax_rate: { title: "Tax rate (%)", minimum: 0, maximum: 100 },
      payment_url: { title: "Payment link", description: "Encoded into the scan-to-pay QR code." },
      payment_notes: { widget: "textarea" },
      footer_text: { description: "Falls back to the Brand Kit footer text when empty." }
    }
  },
  {
    slug: "certificate-course",
    name: "Course Certificate",
    description:
      "Elegant A4 landscape certificate with a decorative double border, crest or logo, recipient and course names, completion details, signature lines and a verification QR code.",
    category: "certificates",
    kind: "pdf",
    default_format: "pdf",
    width: 1123,
    height: 794,
    page_format: "a4",
    landscape: true,
    html: CERTIFICATE_COURSE_HTML,
    css: CERTIFICATE_COURSE_CSS,
    sample_data: {
      organization_name: "Northwind Academy",
      logo_url: "",
      certificate_title: "Certificate of Completion",
      presented_text: "This certificate is proudly presented to",
      recipient_name: "Priya Raman",
      achievement_text: "for successfully completing the course",
      course_title: "Advanced TypeScript for Production Systems",
      completion_date: "2026-11-28",
      hours: 24,
      grade: "Passed with distinction",
      instructor_name: "Daniel Okafor",
      instructor_title: "Lead Instructor",
      credential_id: "NWA-TS-2026-8841",
      verify_url: "https://academy.northwind.studio/verify/NWA-TS-2026-8841"
    },
    field_hints: {
      organization_name: { title: "Organization", description: "Falls back to the Brand Kit name when empty." },
      logo_url: { title: "Logo URL", description: "Replaces the default crest. Falls back to the Brand Kit logo." },
      recipient_name: { title: "Recipient name" },
      course_title: { title: "Course title" },
      completion_date: { title: "Completion date" },
      hours: { title: "Learning hours", minimum: 0 },
      credential_id: { title: "Credential ID" },
      presented_text: { title: "Presentation line", widget: "text" },
      achievement_text: { title: "Achievement line", widget: "text" },
      verify_url: { title: "Verification URL", description: "Encoded into the verification QR code." }
    }
  },
  {
    slug: "quote-proposal",
    name: "Quote & Proposal",
    description:
      "Branded A4 proposal with a gradient header banner, client and author cards, executive summary, pricing table with optional discount, terms and a two-party acceptance signature block.",
    category: "proposals",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: QUOTE_PROPOSAL_HTML,
    css: QUOTE_PROPOSAL_CSS,
    sample_data: {
      company_name: "Northwind Studio",
      logo_url: "",
      project_title: "Customer Portal Redesign & Build",
      quote_number: "Q-2026-0219",
      issue_date: "2026-12-05",
      valid_until: "2027-01-04",
      currency_code: "USD",
      client: {
        name: "Marcus Lee",
        company: "Harborline Logistics",
        email: "marcus.lee@harborline.com"
      },
      prepared_by: {
        name: "Elena Vasquez",
        title: "Head of Client Services",
        email: "elena@northwind.studio"
      },
      executive_summary:
        "Harborline's customers currently track shipments across three disconnected tools. We propose a unified, mobile-first customer portal with real-time tracking, self-service document downloads and proactive delay alerts.\nThe engagement runs for ten weeks across discovery, design and four development sprints, with a dedicated QA and launch phase.",
      line_items: [
        { name: "Discovery workshop", description: "Stakeholder interviews, journey mapping and success metrics", quantity: 1, unit_price: 2400, amount: 2400 },
        { name: "UX and UI design", description: "Wireframes, high-fidelity designs and clickable prototype", quantity: 1, unit_price: 7200, amount: 7200 },
        { name: "Development sprint", description: "Two-week sprint with a dedicated three-person team", quantity: 4, unit_price: 5600, amount: 22400 },
        { name: "QA and launch", description: "Regression testing, performance tuning and go-live support", quantity: 1, unit_price: 1800, amount: 1800 }
      ],
      subtotal: 33800,
      discount: 1800,
      discount_label: "Early signature discount",
      tax: 0,
      tax_label: "Tax",
      total: 32000,
      terms:
        "50% due on signature, 50% on launch. Invoices are payable within 15 days.\nScope changes are estimated separately and require written approval.",
      footer_text: "Northwind Studio LLC - 221 Market Street, San Francisco, CA 94105"
    },
    field_hints: {
      company_name: { title: "Company name", description: "Falls back to the Brand Kit name when empty." },
      logo_url: { title: "Logo URL" },
      project_title: { title: "Project title" },
      quote_number: { title: "Quote number" },
      valid_until: { title: "Valid until" },
      currency_code: { title: "Currency code", description: "ISO 4217 code such as USD, EUR, GBP or INR." },
      executive_summary: { title: "Executive summary", widget: "textarea" },
      line_items: { title: "Line items", minItems: 1 },
      "line_items[].name": { title: "Item" },
      "line_items[].description": { title: "Description", widget: "text" },
      "line_items[].quantity": { title: "Quantity", minimum: 0 },
      "line_items[].unit_price": { title: "Rate" },
      "line_items[].amount": { title: "Line amount" },
      discount: { description: "Leave at 0 to hide the discount row." },
      tax: { description: "Leave at 0 to hide the tax row." },
      terms: { widget: "textarea" }
    }
  },
  {
    slug: "event-ticket",
    name: "Event Ticket",
    description:
      "210mm x 90mm print-ready event ticket with event details, attendee and seat information, a perforated divider and a large scannable QR stub.",
    category: "tickets",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 340,
    page_format: "custom",
    landscape: false,
    html: EVENT_TICKET_HTML,
    css: EVENT_TICKET_CSS,
    sample_data: {
      organizer_name: "DevSummit",
      logo_url: "",
      ticket_type: "VIP Pass",
      event_name: "DevSummit 2027: Building with AI Agents",
      tagline: "Two days of talks, workshops and live demos",
      event_date: "2027-03-18",
      event_time: "9:00 AM - 6:00 PM",
      venue_name: "Moscone Center West",
      venue_address: "800 Howard St, San Francisco, CA",
      attendee_name: "Jordan Patel",
      seat: "Row C, Seat 14",
      gate: "B",
      order_number: "DS27-55120",
      ticket_code: "DS27-VIP-7F3K9Q",
      stub_note: "Present at entry. Non-transferable."
    },
    field_hints: {
      organizer_name: { title: "Organizer", description: "Falls back to the Brand Kit name when empty." },
      ticket_type: { title: "Ticket type" },
      event_name: { title: "Event name" },
      event_date: { title: "Event date" },
      event_time: { title: "Event time", description: "Free text, e.g. 9:00 AM - 6:00 PM." },
      venue_name: { title: "Venue" },
      venue_address: { title: "Venue address", widget: "text" },
      attendee_name: { title: "Attendee name" },
      ticket_code: { title: "Ticket code", description: "Unique code encoded into the QR stub." },
      stub_note: { title: "Stub note", widget: "text" }
    }
  },
  {
    slug: "invoice-minimal-eu",
    name: "EU VAT Invoice (Minimal)",
    description:
      "Minimal A4 B2B invoice for EU sellers with seller and buyer VAT IDs, optional reverse-charge note, IBAN/BIC bank block, net/VAT/total breakdown and translatable labels for English, German, Spanish or French.",
    category: "invoices",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: INVOICE_MINIMAL_EU_HTML,
    css: INVOICE_MINIMAL_EU_CSS,
    sample_data: {
      locale: "en-IE",
      currency_code: "EUR",
      logo_url: "",
      seller: {
        name: "Brightwave Software Ltd.",
        address: "12 Grand Canal Quay\nDublin 2, D02 X576\nIreland",
        vat_id: "IE3456789KH",
        registration: "Company No. 654321",
        email: "accounts@brightwave.ie"
      },
      buyer: {
        name: "Kraemer Logistik GmbH",
        address: "Hafenstrasse 18\n20457 Hamburg\nGermany",
        vat_id: "DE298765432"
      },
      invoice_number: "BW-2026-0318",
      issue_date: "2026-12-10",
      supply_date: "2026-11-30",
      due_date: "2027-01-09",
      payment_reference: "BW-2026-0318",
      items: [
        { description: "Fleet analytics platform, annual licence (25 seats)", quantity: 25, unit: "seats", unit_price: 360, amount: 9000 },
        { description: "Onboarding and data migration", quantity: 3, unit: "days", unit_price: 950, amount: 2850 },
        { description: "Priority support, Q1 2027", quantity: 1, unit: "", unit_price: 1200, amount: 1200 }
      ],
      subtotal: 13050,
      vat_rate: 0,
      vat_amount: 0,
      total: 13050,
      reverse_charge: true,
      reverse_charge_text: "Reverse charge: VAT to be accounted for by the recipient pursuant to Article 196 of Council Directive 2006/112/EC.",
      bank: {
        account_holder: "Brightwave Software Ltd.",
        iban: "IE29 AIBK 9311 5212 3456 78",
        bic: "AIBKIE2D",
        bank_name: "AIB Bank"
      },
      notes: "Payment within 30 days of the invoice date. Please quote the payment reference.",
      labels: {
        invoice: "Invoice",
        invoice_number: "Invoice number",
        issue_date: "Issue date",
        supply_date: "Date of supply",
        due_date: "Due date",
        bill_to: "Bill to",
        vat_id: "VAT ID",
        payment_reference: "Payment reference",
        description: "Description",
        quantity: "Qty",
        unit_price: "Unit price",
        amount: "Net amount",
        reverse_charge: "Reverse charge",
        bank_details: "Bank details",
        account_holder: "Account holder",
        bank: "Bank",
        subtotal: "Net total",
        vat: "VAT",
        total: "Total due"
      },
      footer_text: "Brightwave Software Ltd. - Registered in Ireland - Directors: A. Byrne, C. Walsh"
    },
    field_hints: {
      locale: { title: "Locale", description: "Number and date format, e.g. en-IE, de-DE, es-ES or fr-FR." },
      currency_code: { title: "Currency code", description: "ISO 4217 code such as EUR, PLN, SEK or CHF." },
      logo_url: { title: "Logo URL", description: "HTTPS or data:image URL. Falls back to the Brand Kit logo when empty." },
      "seller.name": { title: "Seller name", description: "Falls back to the Brand Kit name when empty." },
      "seller.address": { title: "Seller address", widget: "textarea" },
      "seller.vat_id": { title: "Seller VAT ID" },
      "seller.registration": { title: "Company registration" },
      "buyer.name": { title: "Buyer name" },
      "buyer.address": { title: "Buyer address", widget: "textarea" },
      "buyer.vat_id": { title: "Buyer VAT ID", description: "Required for intra-EU B2B reverse-charge supplies." },
      invoice_number: { title: "Invoice number" },
      supply_date: { title: "Date of supply", description: "Leave empty when it equals the issue date." },
      items: { title: "Line items", minItems: 1 },
      "items[].description": { title: "Description", widget: "text" },
      "items[].quantity": { title: "Quantity", minimum: 0 },
      "items[].unit": { title: "Unit", description: "Optional, e.g. hours, days or seats." },
      "items[].unit_price": { title: "Net unit price" },
      "items[].amount": { title: "Net line amount", description: "Quantity x net unit price." },
      subtotal: { title: "Net total" },
      vat_rate: { title: "VAT rate (%)", minimum: 0, maximum: 100 },
      vat_amount: { title: "VAT amount" },
      total: { title: "Total due" },
      reverse_charge: { title: "Reverse charge", description: "Shows the reverse-charge note and a 0% VAT line." },
      reverse_charge_text: { title: "Reverse-charge note", widget: "textarea" },
      "bank.iban": { title: "IBAN" },
      "bank.bic": { title: "BIC / SWIFT" },
      notes: { widget: "textarea" },
      labels: { title: "Labels", description: "Translate every printed label, e.g. Rechnung, Factura or Facture." }
    }
  },
  {
    slug: "property-brochure",
    name: "Property Brochure",
    description:
      "A4 real estate flyer with a hero photo, price pill, address, beds/baths/area/year stat bar, two-photo gallery, highlights list, agent card and a QR code linking to the listing.",
    category: "real-estate",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: PROPERTY_BROCHURE_HTML,
    css: PROPERTY_BROCHURE_CSS,
    sample_data: {
      agency_name: "Harbor & Pine Realty",
      logo_url: "",
      status_label: "For sale",
      price: 1285000,
      currency_symbol: "$",
      price_suffix: "",
      title: "Light-filled family home with a landscaped garden",
      address: "48 Willow Crest Drive, Palo Alto, CA 94301",
      hero_image_url: SAMPLE_HOUSE_EXTERIOR,
      beds: 4,
      baths: 3,
      sqft: 2450,
      area_unit: "sq ft",
      year_built: "2018",
      description:
        "Set on a quiet tree-lined street, this modern four-bedroom home pairs an open-plan living space with floor-to-ceiling windows, a chef's kitchen and a private garden that is ready for summer evenings.",
      gallery: [
        { image_url: SAMPLE_HOUSE_LIVING, caption: "Open-plan living room" },
        { image_url: SAMPLE_HOUSE_KITCHEN, caption: "Chef's kitchen with island" }
      ],
      highlights: [
        "Solar panels and battery storage",
        "Two-car garage with EV charger",
        "Walk to top-rated schools",
        "Primary suite with walk-in closet",
        "Smart thermostat and security",
        "Landscaped garden with patio"
      ],
      agent: {
        name: "Rachel Stone",
        title: "Senior Listing Agent",
        phone: "+1 (650) 555-0148",
        email: "rachel@harborandpine.com",
        photo_url: SAMPLE_AGENT_PHOTO
      },
      listing_url: "https://harborandpine.com/listings/48-willow-crest",
      footer_text: "Harbor & Pine Realty - DRE #02145678 - Information deemed reliable but not guaranteed."
    },
    field_hints: {
      agency_name: { title: "Agency name", description: "Falls back to the Brand Kit name when empty." },
      status_label: { title: "Status", description: "For example For sale, For rent or Sold." },
      price: { title: "Price", minimum: 0 },
      currency_symbol: { title: "Currency symbol", description: "Printed before the price, e.g. $, EUR or GBP." },
      price_suffix: { title: "Price suffix", description: "Optional, e.g. /month for rentals." },
      title: { title: "Headline" },
      address: { title: "Address", widget: "text" },
      hero_image_url: { title: "Hero photo URL" },
      beds: { title: "Bedrooms", minimum: 0 },
      baths: { title: "Bathrooms", minimum: 0 },
      sqft: { title: "Living area", minimum: 0 },
      area_unit: { title: "Area unit", description: "For example sq ft or m2." },
      year_built: { title: "Year built" },
      gallery: { title: "Gallery", description: "The first two photos are shown.", maxItems: 2 },
      "gallery[].image_url": { title: "Photo URL" },
      "gallery[].caption": { title: "Caption" },
      highlights: { title: "Highlights", maxItems: 8 },
      "agent.name": { title: "Agent name" },
      "agent.photo_url": { title: "Agent photo URL" },
      listing_url: { title: "Listing URL", description: "Encoded into the QR code." }
    }
  },
  {
    slug: "weekly-report",
    name: "Weekly KPI Report",
    description:
      "A4 executive weekly report with a summary callout, four KPI cards with up/down deltas, a pure-CSS horizontal bar chart, key wins, numbered next-week priorities and optional risks.",
    category: "reports",
    kind: "pdf",
    default_format: "pdf",
    width: 794,
    height: 1123,
    page_format: "a4",
    landscape: false,
    html: WEEKLY_REPORT_HTML,
    css: WEEKLY_REPORT_CSS,
    sample_data: {
      company_name: "Lumen Analytics",
      logo_url: "",
      period_label: "Week 50",
      period_start: "2026-12-07",
      period_end: "2026-12-13",
      report_title: "Weekly Business Review",
      prepared_by: "Sarah Kim, Head of Operations",
      summary:
        "Strong week: revenue beat plan by 6% on the back of three enterprise upgrades, while churn held below target. Support response times slipped slightly during the release and are the main focus for next week.",
      metrics: [
        { label: "Revenue", value: "$184.2k", delta: "12.4% WoW", positive: true, note: "plan $173k" },
        { label: "New customers", value: "312", delta: "8.1% WoW", positive: true, note: "" },
        { label: "Churn rate", value: "1.8%", delta: "0.3 pts", positive: true, note: "lower is better" },
        { label: "First response", value: "2h 14m", delta: "18 min", positive: false, note: "target 2h" }
      ],
      chart_title: "Revenue by channel",
      chart_caption: "Share of weekly revenue",
      chart_bars: [
        { label: "Self-serve", value_label: "$78.6k", percent: 100 },
        { label: "Enterprise", value_label: "$61.3k", percent: 78 },
        { label: "Partners", value_label: "$27.9k", percent: 35.5 },
        { label: "Marketplace", value_label: "$16.4k", percent: 21 }
      ],
      wins: [
        "Closed upgrades with Harborline, Northwind and Kraemer Logistik",
        "Shipped Brand Kits v2 with zero rollback",
        "Cut median render time from 1.4 s to 0.9 s"
      ],
      priorities: [
        "Bring first response time back under 2 hours",
        "Launch the n8n community node beta",
        "Finalize Q1 pricing experiment design"
      ],
      risks: ["Two senior support agents on leave until December 21"],
      footer_text: "Confidential - for internal use only"
    },
    field_hints: {
      company_name: { title: "Company name", description: "Falls back to the Brand Kit name when empty." },
      period_label: { title: "Period label" },
      period_start: { title: "Period start" },
      period_end: { title: "Period end" },
      report_title: { title: "Report title" },
      prepared_by: { title: "Prepared by" },
      summary: { title: "Executive summary", widget: "textarea" },
      metrics: { title: "KPI cards", minItems: 1, maxItems: 4 },
      "metrics[].label": { title: "Label" },
      "metrics[].value": { title: "Value", description: "Pre-formatted, e.g. $184.2k or 2h 14m." },
      "metrics[].delta": { title: "Change", description: "Pre-formatted, e.g. 12.4% WoW." },
      "metrics[].positive": { title: "Good change", description: "Green when checked, red otherwise." },
      "metrics[].note": { title: "Note" },
      chart_title: { title: "Chart title" },
      chart_bars: { title: "Chart bars", maxItems: 8 },
      "chart_bars[].label": { title: "Label" },
      "chart_bars[].value_label": { title: "Value label" },
      "chart_bars[].percent": { title: "Bar length (%)", minimum: 0, maximum: 100 },
      wins: { title: "Key wins" },
      priorities: { title: "Next week priorities" },
      risks: { title: "Risks and blockers" }
    }
  },
  {
    slug: "receipt-payment",
    name: "Payment Receipt",
    description:
      "Clean A5 payment receipt with a PAID stamp, amount paid, receipt number, payment method, transaction ID, itemized lines, totals and a support contact footer.",
    category: "receipts",
    kind: "pdf",
    default_format: "pdf",
    width: 559,
    height: 794,
    page_format: "a5",
    landscape: false,
    html: RECEIPT_PAYMENT_HTML,
    css: RECEIPT_PAYMENT_CSS,
    sample_data: {
      company_name: "Northwind Studio",
      logo_url: "",
      company_address: "221 Market Street, Suite 400\nSan Francisco, CA 94105",
      stamp_text: "Paid",
      currency_code: "USD",
      total_paid: 1033.5,
      paid_at: "2026-12-12T14:32:00Z",
      receipt_number: "RCPT-2026-04417",
      payment_method: "Visa ending in 4242",
      transaction_id: "ch_3QX8k2Lm9Pq",
      customer: { name: "Ava Thompson", email: "ava@lumenanalytics.com" },
      items: [
        { description: "Growth plan (monthly)", quantity: 1, unit_price: 79, amount: 79 },
        { description: "Design workshop seats", quantity: 3, unit_price: 290, amount: 870 }
      ],
      subtotal: 949,
      discount: 0,
      tax_label: "Sales tax (8.9%)",
      tax: 84.5,
      support_email: "billing@northwind.studio",
      footer_text: "Thank you for your payment."
    },
    field_hints: {
      company_name: { title: "Company name", description: "Falls back to the Brand Kit name when empty." },
      company_address: { widget: "textarea" },
      stamp_text: { title: "Stamp text", description: "For example Paid, Refunded or Received." },
      currency_code: { title: "Currency code", description: "ISO 4217 code such as USD, EUR, GBP or INR." },
      total_paid: { title: "Total paid" },
      paid_at: { title: "Payment date and time" },
      receipt_number: { title: "Receipt number" },
      payment_method: { title: "Payment method" },
      transaction_id: { title: "Transaction ID" },
      items: { title: "Line items", minItems: 1 },
      "items[].description": { title: "Description", widget: "text" },
      "items[].quantity": { title: "Quantity", minimum: 0 },
      "items[].unit_price": { title: "Unit price" },
      "items[].amount": { title: "Line amount" },
      discount: { description: "Leave at 0 to hide the discount row." },
      tax: { description: "Leave at 0 to hide the tax row." },
      support_email: { title: "Support email" }
    }
  }
];
