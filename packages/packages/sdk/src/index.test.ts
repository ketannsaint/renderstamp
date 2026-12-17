import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { RenderStamp, RenderStampError, signInstantUrl, verifyWebhookSignature } from "../dist/index.js";

test("signInstantUrl includes ws and produces canonical sorted HMAC-SHA256 signature", async () => {
  const secret = "sec_test_123456";
  const url = await signInstantUrl(
    "og-blog-dark",
    { z_param: "last", a_param: "hello world", ignored: undefined },
    {
      workspaceId: "ws_test_001",
      signingSecret: secret,
      baseUrl: "https://renderstamp.com",
      format: "png",
      expiresAtUnix: 1900000000
    }
  );

  const parsed = new URL(url);
  assert.equal(parsed.origin, "https://renderstamp.com");
  assert.equal(parsed.pathname, "/v1/img/og-blog-dark.png");
  assert.equal(parsed.searchParams.get("ws"), "ws_test_001");

  const expectedMessage =
    "GET\n/v1/img/og-blog-dark.png\na_param=hello%20world&exp=1900000000&ws=ws_test_001&z_param=last";
  const expectedSig = createHmac("sha256", secret).update(expectedMessage).digest("hex");
  assert.equal(parsed.searchParams.get("sig"), expectedSig);
});

test("signInstantUrl requires workspaceId", async () => {
  await assert.rejects(
    () => signInstantUrl("og-blog-dark", {}, { workspaceId: "", signingSecret: "sec" }),
    TypeError
  );
});

test("verifyWebhookSignature validates t=...,v1=... and rejects expired or tampered payloads", async () => {
  const secret = "whsec_test_999";
  const body = JSON.stringify({ type: "batch.completed", data: { job_id: "job_1" } });
  const now = 1_750_000_000;
  const sig = createHmac("sha256", secret).update(`${now}.${body}`).digest("hex");
  const header = `t=${now},v1=${sig}`;

  assert.equal(await verifyWebhookSignature(body, header, secret, { nowUnixSeconds: now + 30 }), true);
  assert.equal(await verifyWebhookSignature(body + " ", header, secret, { nowUnixSeconds: now + 30 }), false);
  assert.equal(await verifyWebhookSignature(body, header, secret, { nowUnixSeconds: now + 600 }), false);
});

test("RenderStamp retries 429 and parses JSON + nested options", async () => {
  let calls = 0;
  const mockFetch: typeof globalThis.fetch = async (_input, init) => {
    calls++;
    assert.equal((init?.headers as Record<string, string>).Authorization, "Bearer rc_live_abc");
    if (calls === 1) {
      return new Response(JSON.stringify({ error: { code: "RATE_LIMITED", message: "Slow down" } }), {
        status: 429,
        headers: { "Retry-After": "0", "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify({ id: "rnd_1", format: "pdf", url: "https://renderstamp.com/r/7d/rnd_1.pdf" }), {
      status: 200,
      headers: { "Content-Type": "application/json", "X-Request-Id": "req_1" }
    });
  };

  const client = new RenderStamp({ apiKey: "rc_live_abc", fetch: mockFetch, maxRetries: 2 });
  const res = await client.render({
    template_id: "invoice-modern",
    data: { total: 100 },
    options: { page_format: "a4", wait_until: "networkidle0" }
  });
  assert.equal(calls, 2);
  assert.equal(res.id, "rnd_1");
  assert.equal(res.url, "https://renderstamp.com/r/7d/rnd_1.pdf");
});

test("RenderStamp throws structured RenderStampError on 4xx", async () => {
  const mockFetch: typeof globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: { code: "QUOTA_EXCEEDED", message: "Upgrade plan" } }), {
      status: 429,
      headers: { "Content-Type": "application/json", "X-Request-Id": "req_quota" }
    });

  const client = new RenderStamp({ apiKey: "rc_live_abc", fetch: mockFetch, maxRetries: 0 });
  await assert.rejects(
    () => client.renderHtml({ html: "<h1>Hi</h1>" }),
    (err: unknown) =>
      err instanceof RenderStampError &&
      err.status === 429 &&
      err.code === "QUOTA_EXCEEDED" &&
      err.requestId === "req_quota"
  );
});
