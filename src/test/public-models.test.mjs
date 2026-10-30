import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClaudeGateway } from "../../server/compat/backend/claude-gateway.mjs";
import { PUBLIC_CLAUDE_MODELS, publicClaudeModels } from "../../server/compat/backend/public-models.mjs";
import { sealSecret } from "../../server/compat/backend/integrations.mjs";
import { JsonStore } from "../../server/compat/backend/store.mjs";
import { emptyState } from "../../server/compat/backend/schema.mjs";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function backendFor(token) {
  return {
    async authenticateClientToken(supplied) {
      return supplied === token ? { id: "client-1", status: "active" } : null;
    },
  };
}

async function catalogStore() {
  const directory = await mkdtemp(path.join(tmpdir(), "cc-gateway-models-"));
  const state = emptyState();
  const secretEnv = { ...process.env, OAUTH_TOKEN_ENCRYPTION_KEY: "public-model-test-key" };
  const token = sealSecret("upstream-token", { env: secretEnv });
  if (!token) throw new Error("test credential was not sealed");
  state.oauthAccounts.push({
    id: "account-1",
    provider: "anthropic",
    auth_kind: "oauth",
    inference_backend: "native",
    status: "active",
    enabled: true,
    access_token_enc: token,
  });
  const store = new JsonStore(path.join(directory, "state.json"), { seed: () => state });
  await store.init();
  return {
    store,
    async close() { await rm(directory, { recursive: true, force: true }); },
  };
}

function stubCredentialAccess(gateway) {
  gateway.accountProxy = async () => ({ ok: true, proxyUrl: null });
  gateway.logRequestIfEnabled = async () => {};
  gateway.updateAccountMetrics = async () => {};
  gateway.settleBilling = async () => ({ spend_usd: 0, billing_multiplier: 1 });
}

function unusedCatalogStore() {
  return {
    async collection() {
      return [];
    },
  };
}

async function withServer(handler, run) {
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const { port } = server.address();
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("public model catalog keeps console models and verified aliases", () => {
  const ids = publicClaudeModels({ PUBLIC_MODELS: "claude-opus-4-9,not-claude,claude-sonnet-4-6" }).map((model) => model.id);
  assert.equal(ids.length, 20);
  assert.equal(ids[0], "claude-fable-5-1");
  assert.equal(ids.includes("claude-mythos-5-1"), true);
  assert.equal(ids.includes("claude-opus-4-5-20251101"), true);
  assert.equal(ids.includes("claude-sonnet-4-5-20250929"), true);
  assert.equal(ids.at(-1), "claude-opus-4-9");
});

test("GET /v1/models requires the same client key as inference", async () => {
  const token = "sk-test-model-catalog";
  const gateway = createClaudeGateway({
    store: unusedCatalogStore(),
    backend: backendFor(token),
    licenseAccess: async () => ({ allowed: true }),
  });
  await withServer((req, res) => gateway.handleModels(req, res), async (base) => {
    const missing = await fetch(`${base}/v1/models`);
    assert.equal(missing.status, 401);

    const response = await fetch(`${base}/v1/models`, { headers: { "x-api-key": token } });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.object, "list");
    assert.equal(body.data.length, 19);
    assert.equal(body.data[0].id, "claude-fable-5-1");
    assert.equal(body.data.some((model) => model.id === "claude-sonnet-4-5-20250929"), true);
    assert.equal(hashToken(token).length, 64);
  });
});

test("every listed model is forwarded unchanged with the same API key", async () => {
  const token = "sk-test-model-catalog";
  const seen = [];
  const fixture = await catalogStore();
  const previousKey = process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "public-model-test-key";
  const gateway = createClaudeGateway({
    store: fixture.store,
    backend: backendFor(token),
    licenseAccess: async () => ({ allowed: true }),
    fetchImpl: async (_url, request) => {
      seen.push(JSON.parse(request.body).model);
      return new Response(JSON.stringify({ id: "msg_test", type: "message", role: "assistant", model: seen.at(-1), content: [{ type: "text", text: "pong" }], usage: { input_tokens: 1, output_tokens: 1 } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    },
  });
  stubCredentialAccess(gateway);

  try {
    await withServer((req, res) => gateway.handle(req, res), async (base) => {
      for (const model of PUBLIC_CLAUDE_MODELS) {
        const response = await fetch(`${base}/v1/messages`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
          body: JSON.stringify({ model: model.id, max_tokens: 16, messages: [{ role: "user", content: "ping" }] }),
        });
        assert.equal(response.status, 200, model.id);
      }
      const rejected = await fetch(`${base}/v1/messages`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": token },
        body: JSON.stringify({ model: "claude-not-listed", max_tokens: 16, messages: [{ role: "user", content: "ping" }] }),
      });
      assert.equal(rejected.status, 400);
    });
  } finally {
    if (previousKey === undefined) delete process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
    else process.env.OAUTH_TOKEN_ENCRYPTION_KEY = previousKey;
    await fixture.close();
  }
  assert.deepEqual(seen, PUBLIC_CLAUDE_MODELS.map((model) => model.id));
});
