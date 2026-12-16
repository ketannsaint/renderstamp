/**
 * RenderStamp for Google Sheets (Apps Script, V8 runtime).
 *
 * Turns spreadsheet rows into branded PDFs or images with the RenderStamp API
 * and writes the CDN links back into the sheet.
 *
 * Setup (about 2 minutes):
 *   1. In the spreadsheet: Extensions > Apps Script. Paste this file, save, reload the sheet.
 *   2. Menu RenderStamp > Set API key. Paste an rc_live_ key from https://renderstamp.com/app/api-keys.
 *      The key is stored in your user properties (only you can read it), never in the sheet.
 *   3. Menu RenderStamp > Choose template. Pick a template ID such as invoice-modern or og-blog-dark.
 *   4. Row 1 holds the template variable names. Use dots for nested values (client.name) and
 *      JSON for lists (items = [{"description":"Design","quantity":1,"unit_price":500,"amount":500}]).
 *   5. Select rows and run RenderStamp > Render selected rows (or Render all rows).
 *
 * Output columns (created automatically when missing):
 *   renderstamp_url     public CDN link of the PDF or image
 *   renderstamp_status  rendered / cached / failed: <reason>
 *
 * Rows are sent with POST /v1/render/batch in chunks sized to your plan
 * (5 Free, 10 Starter, 20 Growth and Scale). Unchanged rows hit the cache and cost 0 credits.
 * Apps Script stops a run after 6 minutes; the script stops early and tells you where to continue.
 */

var RC_DEFAULT_BASE_URL = 'https://renderstamp.com';
var RC_URL_COLUMN = 'renderstamp_url';
var RC_STATUS_COLUMN = 'renderstamp_status';
var RC_RESERVED_COLUMNS = [RC_URL_COLUMN, RC_STATUS_COLUMN];
var RC_MAX_RUNTIME_MS = 5 * 60 * 1000;
var RC_BLOCKED_KEYS = ['__proto__', 'constructor', 'prototype'];
var RC_PROP_API_KEY = 'RENDERSTAMP_API_KEY';
var RC_PROP_BASE_URL = 'RENDERSTAMP_BASE_URL';
var RC_PROP_TEMPLATE = 'RENDERSTAMP_TEMPLATE_ID';
var RC_PROP_FORMAT = 'RENDERSTAMP_FORMAT';

/* ------------------------------------------------------------------ */
/* Menu                                                                */
/* ------------------------------------------------------------------ */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('RenderStamp')
    .addItem('Render selected rows', 'renderCraftRenderSelection')
    .addItem('Render all rows', 'renderCraftRenderAll')
    .addSeparator()
    .addItem('Choose template', 'renderCraftChooseTemplate')
    .addItem('Choose output format', 'renderCraftChooseFormat')
    .addItem('Check usage', 'renderCraftShowUsage')
    .addSeparator()
    .addItem('Set API key', 'renderCraftSetApiKey')
    .addItem('Set API base URL', 'renderCraftSetBaseUrl')
    .addToUi();
}

function onInstall() {
  onOpen();
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

function renderCraftSetApiKey() {
  var ui = SpreadsheetApp.getUi();
  var response = ui.prompt(
    'RenderStamp API key',
    'Paste your API key (starts with rc_live_). It is stored only in your user properties.',
    ui.ButtonSet.OK_CANCEL
  );
  if (response.getSelectedButton() !== ui.Button.OK) return;
  var key = response.getResponseText().trim();
  if (!/^rc_live_[A-Za-z0-9_-]{16,}$/.test(key)) {
    ui.alert('That does not look like a RenderStamp key. Keys start with rc_live_.');
    return;
  }
  PropertiesService.getUserProperties().setProperty(RC_PROP_API_KEY, key);
  try {
    var usage = rcRequest_('get', '/v1/usage');
    ui.alert('Connected. Plan: ' + rcPlanLabel_(usage) + '. Credits remaining this month: ' + rcNumber_(usage.credits_remaining) + '.');
  } catch (error) {
    PropertiesService.getUserProperties().deleteProperty(RC_PROP_API_KEY);
    ui.alert('The key was not saved: ' + error.message);
  }
}

function renderCraftSetBaseUrl() {
  var ui = SpreadsheetApp.getUi();
  var current = rcBaseUrl_();
  var response = ui.prompt('RenderStamp API base URL', 'Current: ' + current + '\nLeave empty to reset to ' + RC_DEFAULT_BASE_URL + '.', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() !== ui.Button.OK) return;
  var value = response.getResponseText().trim().replace(/\/+$/, '').replace(/\/v1$/i, '');
  var properties = PropertiesService.getUserProperties();
  if (value === '') {
    properties.deleteProperty(RC_PROP_BASE_URL);
    ui.alert('Base URL reset to ' + RC_DEFAULT_BASE_URL + '.');
    return;
  }
  if (!/^https:\/\/[A-Za-z0-9.-]+(:\d+)?(\/[A-Za-z0-9._~\/-]*)?$/.test(value)) {
    ui.alert('The base URL must start with https://');
    return;
  }
  properties.setProperty(RC_PROP_BASE_URL, value);
  ui.alert('Base URL set to ' + value + '.');
}

function renderCraftChooseTemplate() {
  var ui = SpreadsheetApp.getUi();
  var listing = '';
  try {
    var templates = rcListTemplates_();
    listing = templates.slice(0, 30).map(function (template) {
      return template.id + '  -  ' + template.name + ' (' + template.kind + ')';
    }).join('\n');
  } catch (error) {
    listing = 'Could not load the template list: ' + error.message;
  }
  var current = PropertiesService.getDocumentProperties().getProperty(RC_PROP_TEMPLATE) || 'none';
  var response = ui.prompt('Choose a template', 'Current: ' + current + '\n\n' + listing + '\n\nEnter a template ID:', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() !== ui.Button.OK) return;
  var templateId = response.getResponseText().trim();
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(templateId)) {
    ui.alert('Template IDs contain only letters, numbers, dashes and underscores.');
    return;
  }
  var template;
  try {
    template = rcRequest_('get', '/v1/templates/' + encodeURIComponent(templateId));
  } catch (error) {
    ui.alert(error.message);
    return;
  }
  PropertiesService.getDocumentProperties().setProperty(RC_PROP_TEMPLATE, template.id);
  var variables = template.variables_schema && template.variables_schema.properties ? Object.keys(template.variables_schema.properties) : [];
  var required = template.variables_schema && template.variables_schema.required ? template.variables_schema.required : [];
  var setHeaders = ui.alert(
    'Template set: ' + template.name,
    'Variables: ' + variables.join(', ') + '\nRequired: ' + (required.join(', ') || 'none') +
      '\n\nWrite these variable names into row 1 of the active sheet? Existing headers are kept.',
    ui.ButtonSet.YES_NO
  );
  if (setHeaders === ui.Button.YES) {
    rcEnsureHeaders_(SpreadsheetApp.getActiveSheet(), variables, template.sample_data || {});
  }
}

function renderCraftChooseFormat() {
  var ui = SpreadsheetApp.getUi();
  var properties = PropertiesService.getDocumentProperties();
  var current = properties.getProperty(RC_PROP_FORMAT) || 'template default';
  var response = ui.prompt('Output format', 'Current: ' + current + '\nEnter pdf, png, jpeg, webp, or leave empty for the template default.', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() !== ui.Button.OK) return;
  var value = response.getResponseText().trim().toLowerCase();
  if (value === '') {
    properties.deleteProperty(RC_PROP_FORMAT);
    ui.alert('Using the template default format.');
    return;
  }
  if (['pdf', 'png', 'jpeg', 'webp'].indexOf(value) === -1) {
    ui.alert('Use pdf, png, jpeg or webp.');
    return;
  }
  properties.setProperty(RC_PROP_FORMAT, value);
  ui.alert('Output format set to ' + value + '.');
}

function renderCraftShowUsage() {
  var ui = SpreadsheetApp.getUi();
  try {
    var usage = rcRequest_('get', '/v1/usage');
    var limits = usage.limits || {};
    ui.alert(
      'RenderStamp usage',
      'Plan: ' + rcPlanLabel_(usage) +
        '\nCredits used: ' + rcNumber_(usage.credits_used) + ' of ' + rcNumber_(usage.credits_limit) +
        '\nCredits remaining: ' + rcNumber_(usage.credits_remaining) +
        '\nMax rows per batch: ' + rcNumber_(limits.max_sync_batch),
      ui.ButtonSet.OK
    );
  } catch (error) {
    ui.alert(error.message);
  }
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

function renderCraftRenderSelection() {
  var sheet = SpreadsheetApp.getActiveSheet();
  var ranges = sheet.getActiveRangeList();
  if (ranges === null) {
    SpreadsheetApp.getUi().alert('Select one or more data rows first.');
    return;
  }
  var rows = {};
  ranges.getRanges().forEach(function (range) {
    for (var row = range.getRow(); row < range.getRow() + range.getNumRows(); row++) {
      if (row > 1) rows[row] = true;
    }
  });
  var rowNumbers = Object.keys(rows).map(Number).sort(function (a, b) { return a - b; });
  rcRenderRows_(sheet, rowNumbers);
}

function renderCraftRenderAll() {
  var sheet = SpreadsheetApp.getActiveSheet();
  var lastRow = sheet.getLastRow();
  var rowNumbers = [];
  for (var row = 2; row <= lastRow; row++) rowNumbers.push(row);
  rcRenderRows_(sheet, rowNumbers);
}

function rcRenderRows_(sheet, rowNumbers) {
  var ui = SpreadsheetApp.getUi();
  var templateId = PropertiesService.getDocumentProperties().getProperty(RC_PROP_TEMPLATE);
  if (!templateId) {
    ui.alert('Choose a template first (RenderStamp > Choose template).');
    return;
  }
  if (rowNumbers.length === 0) {
    ui.alert('There are no data rows to render. Row 1 holds the variable names.');
    return;
  }
  var lock = LockService.getDocumentLock();
  if (!lock.tryLock(5000)) {
    ui.alert('Another RenderStamp run is in progress for this spreadsheet.');
    return;
  }
  try {
    var started = Date.now();
    var columns = rcEnsureHeaders_(sheet, [], {});
    var headers = columns.headers;
    var usage = rcRequest_('get', '/v1/usage');
    var chunkSize = Math.max(1, Math.min(20, Number((usage.limits || {}).max_sync_batch) || 5));
    var format = PropertiesService.getDocumentProperties().getProperty(RC_PROP_FORMAT);
    var lastColumn = sheet.getLastColumn();
    var counts = { rendered: 0, cached: 0, failed: 0, skipped: 0 };
    var stoppedAt = null;

    for (var start = 0; start < rowNumbers.length; start += chunkSize) {
      if (Date.now() - started > RC_MAX_RUNTIME_MS) {
        stoppedAt = rowNumbers[start];
        break;
      }
      var chunkRows = rowNumbers.slice(start, start + chunkSize);
      var entries = [];
      chunkRows.forEach(function (rowNumber) {
        var values = sheet.getRange(rowNumber, 1, 1, lastColumn).getValues()[0];
        var built = rcRowToData_(headers, values);
        if (built.empty) {
          counts.skipped++;
          return;
        }
        if (built.error) {
          rcWriteResult_(sheet, columns, rowNumber, '', 'failed: ' + built.error);
          counts.failed++;
          return;
        }
        entries.push({ row: rowNumber, data: built.data });
      });
      if (entries.length === 0) continue;

      var body = { template_id: templateId, items: entries.map(function (entry) { return entry.data; }) };
      if (format) body.format = format;
      var job;
      try {
        job = rcRequest_('post', '/v1/render/batch', body);
      } catch (error) {
        entries.forEach(function (entry) {
          rcWriteResult_(sheet, columns, entry.row, '', 'failed: ' + error.message);
          counts.failed++;
        });
        if (/QUOTA_EXCEEDED|DAILY_CAPACITY_REACHED|UNAUTHORIZED/.test(error.message)) {
          stoppedAt = entries[0].row;
          break;
        }
        continue;
      }
      var results = {};
      (job.results || []).forEach(function (result) { results[result.index] = result; });
      entries.forEach(function (entry, index) {
        var result = results[index];
        if (result && result.status === 'succeeded' && result.url) {
          rcWriteResult_(sheet, columns, entry.row, result.url, result.cached ? 'cached' : 'rendered');
          if (result.cached) counts.cached++; else counts.rendered++;
        } else {
          var reason = 'NO_RESULT: the batch returned no result for this row';
          if (result) {
            reason = result.error || [result.error_code, result.error_message].filter(Boolean).join(' ') || 'RENDER_FAILED';
          }
          rcWriteResult_(sheet, columns, entry.row, '', 'failed: ' + reason);
          counts.failed++;
        }
      });
      SpreadsheetApp.flush();
    }

    var summary = 'Rendered: ' + counts.rendered + '\nFrom cache (free): ' + counts.cached + '\nFailed: ' + counts.failed + '\nEmpty rows skipped: ' + counts.skipped;
    if (stoppedAt !== null) {
      summary += '\n\nStopped before row ' + stoppedAt + '. Select the remaining rows and run Render selected rows again.';
    }
    ui.alert('RenderStamp', summary, ui.ButtonSet.OK);
  } catch (error) {
    ui.alert(error.message);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Converts one row into template data. Header "client.name" creates nested
 * objects; cells that contain a JSON array or object are parsed; Date cells
 * become YYYY-MM-DD.
 */
function rcRowToData_(headers, values) {
  var data = {};
  var hasValue = false;
  for (var column = 0; column < headers.length; column++) {
    var header = headers[column];
    if (!header || RC_RESERVED_COLUMNS.indexOf(header) !== -1) continue;
    var value = values[column];
    if (value === '' || value === null || value === undefined) continue;
    hasValue = true;
    if (Object.prototype.toString.call(value) === '[object Date]') {
      value = Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    } else if (typeof value === 'string') {
      var trimmed = value.trim();
      if ((trimmed.charAt(0) === '[' && trimmed.charAt(trimmed.length - 1) === ']') || (trimmed.charAt(0) === '{' && trimmed.charAt(trimmed.length - 1) === '}')) {
        try {
          value = JSON.parse(trimmed);
        } catch (error) {
          return { error: 'column "' + header + '" contains invalid JSON' };
        }
      }
    }
    var parts = header.split('.');
    for (var index = 0; index < parts.length; index++) {
      if (parts[index] === '' || RC_BLOCKED_KEYS.indexOf(parts[index]) !== -1) {
        return { error: 'column "' + header + '" is not a valid variable name' };
      }
    }
    var target = data;
    for (var depth = 0; depth < parts.length - 1; depth++) {
      if (typeof target[parts[depth]] !== 'object' || target[parts[depth]] === null || Array.isArray(target[parts[depth]])) {
        target[parts[depth]] = {};
      }
      target = target[parts[depth]];
    }
    target[parts[parts.length - 1]] = value;
  }
  return hasValue ? { data: data } : { empty: true };
}

/** Makes sure the variable columns and the two output columns exist in row 1. */
function rcEnsureHeaders_(sheet, variables, sampleData) {
  var lastColumn = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(function (value) { return String(value).trim(); });
  if (headers.length === 1 && headers[0] === '') headers = [];
  var added = [];
  variables.concat(RC_RESERVED_COLUMNS).forEach(function (name) {
    if (headers.indexOf(name) === -1) {
      headers.push(name);
      added.push(name);
    }
  });
  if (added.length > 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    if (sheet.getLastRow() < 2 && sampleData && Object.keys(sampleData).length > 0) {
      var sampleRow = headers.map(function (header) {
        if (RC_RESERVED_COLUMNS.indexOf(header) !== -1) return '';
        var value = sampleData[header];
        if (value === undefined || value === null) return '';
        return typeof value === 'object' ? JSON.stringify(value) : value;
      });
      sheet.getRange(2, 1, 1, headers.length).setValues([sampleRow]);
    }
  }
  return {
    headers: headers,
    urlColumn: headers.indexOf(RC_URL_COLUMN) + 1,
    statusColumn: headers.indexOf(RC_STATUS_COLUMN) + 1
  };
}

function rcWriteResult_(sheet, columns, rowNumber, url, status) {
  sheet.getRange(rowNumber, columns.urlColumn).setValue(url);
  sheet.getRange(rowNumber, columns.statusColumn).setValue(String(status).slice(0, 300));
}

/* ------------------------------------------------------------------ */
/* API client                                                          */
/* ------------------------------------------------------------------ */

function rcBaseUrl_() {
  return PropertiesService.getUserProperties().getProperty(RC_PROP_BASE_URL) || RC_DEFAULT_BASE_URL;
}

function rcApiKey_() {
  var key = PropertiesService.getUserProperties().getProperty(RC_PROP_API_KEY);
  if (!key) throw new Error('Set your API key first (RenderStamp > Set API key).');
  return key;
}

/**
 * Calls the RenderStamp API and returns the parsed JSON body. Retries once on
 * short rate limits (429/503 with Retry-After of 20 seconds or less) and turns
 * the API error envelope into "CODE: message".
 */
function rcRequest_(method, path, body) {
  var options = {
    method: method,
    muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + rcApiKey_(), Accept: 'application/json' }
  };
  if (body !== undefined) {
    options.contentType = 'application/json';
    options.payload = JSON.stringify(body);
  }
  for (var attempt = 0; attempt < 2; attempt++) {
    var response = UrlFetchApp.fetch(rcBaseUrl_() + path, options);
    var status = response.getResponseCode();
    var text = response.getContentText();
    var parsed = null;
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch (error) {
      parsed = null;
    }
    if (status >= 200 && status < 300 && parsed !== null) return parsed;
    var envelope = parsed && parsed.error ? parsed.error : {};
    var code = envelope.code || 'HTTP_' + status;
    var headers = response.getHeaders();
    var retryAfter = Number(headers['Retry-After'] || headers['retry-after'] || 0);
    if (attempt === 0 && (code === 'RATE_LIMITED' || code === 'UPSTREAM_RATE_LIMITED') && retryAfter > 0 && retryAfter <= 20) {
      Utilities.sleep(retryAfter * 1000);
      continue;
    }
    throw new Error(code + ': ' + (envelope.message || 'RenderStamp returned HTTP ' + status + '.'));
  }
  throw new Error('RATE_LIMITED: RenderStamp is busy. Try again in a minute.');
}

function rcListTemplates_() {
  var page = rcRequest_('get', '/v1/templates?limit=100');
  return (page.items || []).concat(page.builtin || []).map(function (template) {
    return { id: template.id, name: template.name, kind: template.kind };
  });
}

function rcPlanLabel_(usage) {
  var plan = usage.plan;
  if (plan && typeof plan === 'object') return plan.name || plan.key || 'unknown';
  return plan || 'unknown';
}

function rcNumber_(value) {
  return typeof value === 'number' ? value.toLocaleString() : String(value === undefined ? '-' : value);
}
