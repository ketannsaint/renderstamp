import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getConfigPath, resolveCredentials, runCli } from "./index.ts";

describe("renderstamp-cli", () => {
  it("resolves credentials from flags over env and config", () => {
    const creds = resolveCredentials(
      { apiKey: "rc_live_flag", baseUrl: "https://custom.example" },
      { apiKey: "rc_live_cfg", baseUrl: "https://cfg.example" },
      { RENDERSTAMP_API_KEY: "rc_live_env" }
    );
    assert.equal(creds.apiKey, "rc_live_flag");
    assert.equal(creds.baseUrl, "https://custom.example");
  });

  it("falls back to env and then config", () => {
    const creds = resolveCredentials({}, { apiKey: "rc_live_cfg" }, {});
    assert.equal(creds.apiKey, "rc_live_cfg");
    assert.equal(creds.baseUrl, "https://renderstamp.com");
  });

  it("throws when apiKey is missing", () => {
    assert.throws(() => resolveCredentials({}, {}, {}), /Missing API key/);
  });

  it("builds config path under .renderstamp", () => {
    const p = getConfigPath("/tmp/test-home");
    assert.ok(p.endsWith("config.json"));
    assert.ok(p.includes(".renderstamp"));
  });

  it("prints help and exits 0", async () => {
    const code = await runCli(["--help"]);
    assert.equal(code, 0);
  });
});
