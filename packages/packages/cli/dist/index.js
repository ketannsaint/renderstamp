#!/usr/bin/env node
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { RenderStamp, RenderStampError } from "renderstamp";
export function getConfigPath(homeDir = homedir()) {
    return join(homeDir, ".renderstamp", "config.json");
}
export async function loadConfig(configPath = getConfigPath()) {
    if (!existsSync(configPath))
        return {};
    try {
        const raw = await readFile(configPath, "utf8");
        const parsed = JSON.parse(raw);
        return typeof parsed === "object" && parsed !== null ? parsed : {};
    }
    catch {
        return {};
    }
}
export async function saveConfig(config, configPath = getConfigPath()) {
    await mkdir(dirname(configPath), { recursive: true });
    await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
}
export function resolveCredentials(flags, config, env = process.env) {
    const apiKey = (flags.apiKey ?? env["RENDERSTAMP_API_KEY"] ?? config.apiKey ?? "").trim();
    const baseUrl = (flags.baseUrl ?? env["RENDERSTAMP_BASE_URL"] ?? config.baseUrl ?? "https://renderstamp.com").trim();
    if (!apiKey) {
        throw new Error("Missing API key. Run `renderstamp login --key rc_live_...` or set RENDERSTAMP_API_KEY.");
    }
    return { apiKey, baseUrl };
}
async function readValueOrFile(input) {
    if (input.startsWith("@")) {
        return readFile(resolve(input.slice(1)), "utf8");
    }
    if (existsSync(resolve(input)) && /\.(html|htm|md|markdown|json)$/i.test(input)) {
        return readFile(resolve(input), "utf8");
    }
    return input;
}
function printHelp() {
    console.log(`renderstamp-cli v1.0.0 — Render PDFs, images, Markdown, and carousels from the terminal.

Usage:
  renderstamp <command> [options]

Commands:
  login      Save and verify your RenderStamp API key (~/.renderstamp/config.json)
  templates  List available built-in and workspace templates
  render     Render a template, HTML, Markdown, or URL to PDF/PNG/JPEG/WebP
  usage      Check current plan and remaining monthly credits

Options:
  --key <rc_live_...>   API key (or set RENDERSTAMP_API_KEY)
  --base-url <url>      Override API base URL (default: https://renderstamp.com)
  --json                Print raw JSON output
  -h, --help            Show help

Examples:
  renderstamp login --key rc_live_123456
  renderstamp templates --kind pdf
  renderstamp render --template invoice-modern --format pdf --data '{"invoice_number":"INV-1"}' --out invoice.pdf
  renderstamp render --markdown @report.md --theme executive --format pdf --out report.pdf
  renderstamp render --html "<h1>Hello</h1>" --format png --out hello.png
`);
}
async function handleLogin(rest) {
    const { values } = parseArgs({
        args: rest,
        options: {
            key: { type: "string" },
            "base-url": { type: "string" },
            json: { type: "boolean", default: false }
        },
        allowPositionals: true
    });
    const apiKey = (values.key ?? process.env["RENDERSTAMP_API_KEY"] ?? "").trim();
    if (!apiKey) {
        throw new Error("Pass --key rc_live_... (get a free key at https://renderstamp.com/app/api-keys).");
    }
    const baseUrl = (values["base-url"] ?? "https://renderstamp.com").trim();
    const client = new RenderStamp({ apiKey, baseUrl });
    const usage = await client.getUsage();
    const configPath = getConfigPath();
    await saveConfig({ apiKey, baseUrl }, configPath);
    if (values.json) {
        console.log(JSON.stringify({ ok: true, configPath, usage }, null, 2));
    }
    else {
        console.log(`Authenticated! Saved credentials to ${configPath}`);
    }
}
async function handleTemplates(rest) {
    const { values } = parseArgs({
        args: rest,
        options: {
            key: { type: "string" },
            "base-url": { type: "string" },
            kind: { type: "string" },
            json: { type: "boolean", default: false }
        },
        allowPositionals: true
    });
    const creds = resolveCredentials({ apiKey: values.key, baseUrl: values["base-url"] }, await loadConfig());
    const client = new RenderStamp(creds);
    const res = await client.listTemplates();
    const items = Array.isArray(res["templates"]) ? res["templates"] : [];
    const filtered = values.kind ? items.filter((t) => String(t["kind"] ?? "").toLowerCase() === values.kind?.toLowerCase()) : items;
    if (values.json) {
        console.log(JSON.stringify(filtered, null, 2));
        return;
    }
    for (const t of filtered) {
        console.log(`${String(t["slug"] ?? t["id"] ?? "")}\t[${String(t["kind"] ?? "")}]\t${String(t["name"] ?? "")}`);
    }
}
async function handleRender(rest) {
    const { values } = parseArgs({
        args: rest,
        options: {
            key: { type: "string" },
            "base-url": { type: "string" },
            template: { type: "string", short: "t" },
            html: { type: "string" },
            markdown: { type: "string", short: "m" },
            url: { type: "string" },
            format: { type: "string", short: "f", default: "pdf" },
            data: { type: "string", short: "d" },
            theme: { type: "string", default: "executive" },
            out: { type: "string", short: "o" },
            "zero-retention": { type: "boolean", default: false },
            json: { type: "boolean", default: false }
        },
        allowPositionals: true
    });
    const creds = resolveCredentials({ apiKey: values.key, baseUrl: values["base-url"] }, await loadConfig());
    const client = new RenderStamp(creds);
    const format = values.format;
    const responseType = values.out ? "binary" : "url";
    const parsedData = values.data ? JSON.parse(await readValueOrFile(values.data)) : undefined;
    let result;
    if (values.template) {
        result = await client.render({
            template_id: values.template,
            format,
            ...(parsedData !== undefined ? { data: parsedData } : {}),
            zero_retention: values["zero-retention"],
            response_type: responseType
        });
    }
    else if (values.html) {
        result = await client.renderHtml({
            html: await readValueOrFile(values.html),
            format,
            ...(parsedData !== undefined ? { data: parsedData } : {}),
            zero_retention: values["zero-retention"],
            response_type: responseType
        });
    }
    else if (values.markdown) {
        result = await client.renderMarkdown({
            markdown: await readValueOrFile(values.markdown),
            theme: values.theme,
            format: format === "png" ? "png" : "pdf",
            zero_retention: values["zero-retention"],
            response_type: responseType
        });
    }
    else if (values.url) {
        result = await client.renderUrl({ url: values.url, format });
    }
    else {
        throw new Error("Specify one of --template, --html, --markdown, or --url.");
    }
    if (values.out) {
        const outPath = resolve(values.out);
        if (result.bytes instanceof Uint8Array) {
            await writeFile(outPath, result.bytes);
        }
        else if (typeof result.url === "string") {
            const resp = await fetch(result.url);
            const buf = new Uint8Array(await resp.arrayBuffer());
            await writeFile(outPath, buf);
        }
        if (values.json) {
            console.log(JSON.stringify({ ok: true, out: outPath, id: result.id, credits_used: result.credits_used }, null, 2));
        }
        else {
            console.log(`Saved ${outPath} (credits_used=${result.credits_used ?? 0})`);
        }
        return;
    }
    if (values.json) {
        console.log(JSON.stringify(result, null, 2));
    }
    else if ("url" in result) {
        console.log(result.url);
    }
    else {
        console.log(JSON.stringify(result, null, 2));
    }
}
async function handleUsage(rest) {
    const { values } = parseArgs({
        args: rest,
        options: {
            key: { type: "string" },
            "base-url": { type: "string" },
            json: { type: "boolean", default: false }
        },
        allowPositionals: true
    });
    const creds = resolveCredentials({ apiKey: values.key, baseUrl: values["base-url"] }, await loadConfig());
    const client = new RenderStamp(creds);
    const usage = await client.getUsage();
    console.log(JSON.stringify(usage, null, 2));
}
export async function runCli(argv) {
    const [command, ...rest] = argv;
    if (!command || command === "--help" || command === "-h" || command === "help") {
        printHelp();
        return 0;
    }
    if (command === "--version" || command === "-v") {
        console.log("1.0.0");
        return 0;
    }
    try {
        switch (command) {
            case "login":
                await handleLogin(rest);
                return 0;
            case "templates":
                await handleTemplates(rest);
                return 0;
            case "render":
                await handleRender(rest);
                return 0;
            case "usage":
                await handleUsage(rest);
                return 0;
            default:
                console.error(`Unknown command: ${command}`);
                printHelp();
                return 1;
        }
    }
    catch (err) {
        if (err instanceof RenderStampError) {
            console.error(`RenderStamp API Error (${err.status} ${err.code}): ${err.message}`);
        }
        else {
            console.error(err instanceof Error ? err.message : String(err));
        }
        return 1;
    }
}
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("index.js") || process.argv[1]?.endsWith("index.ts")) {
    runCli(process.argv.slice(2)).then((code) => {
        if (code !== 0)
            process.exit(code);
    });
}
//# sourceMappingURL=index.js.map