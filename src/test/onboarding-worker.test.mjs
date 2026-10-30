import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

// The worker encrypts queued Session Keys using the same deployment key as the
// rest of the application. Set a deterministic test key before loading it.
process.env.OAUTH_TOKEN_ENCRYPTION_KEY = "onboarding-worker-test-key";

const { sealSecret } = await import("../../server/compat/backend/integrations.mjs");
const {
  processOnboardingItem,
  processOnboardingQueue,
  startOnboardingWorker,
} = await import("../../server/compat/backend/onboarding-worker.mjs");

function row(id, values = {}) {
  return { id, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...values };
}

class MemoryStore {
  constructor(seed = {}) {
    this.data = {
      onboardingQueue: [],
      onboardingTasks: [],
      onboardingRuns: [],
      onboardingEvents: [],
      oauthAccounts: [],
      users: [],
      ...seed,
    };
    this._tail = Promise.resolve();
  }

  _enqueue(operation) {
    const run = this._tail.then(operation, operation);
    this._tail = run.catch(() => undefined);
    return run;
  }

  async collection(name) { await this._tail; return structuredClone(this.data[name] || []); }
  async get(name, id) { await this._tail; return structuredClone((this.data[name] || []).find((value) => value.id === id) || null); }
  async insert(name, value) {
    return this._enqueue(async () => {
      this.data[name] ||= [];
      this.data[name].push(structuredClone(value));
      return structuredClone(value);
    });
  }
  async update(name, id, updater) {
    return this._enqueue(async () => {
      const values = this.data[name] || [];
      const index = values.findIndex((value) => value.id === id);
      if (index < 0) return null;
      const next = await updater(structuredClone(values[index]));
      values[index] = structuredClone(next);
      return structuredClone(next);
    });
  }
  async transact(fn) {
    return this._enqueue(async () => {
      const state = structuredClone(this.data);
      const result = await fn(state);
      this.data = state;
      return result;
    });
  }
}

function encryptedQueue(id, taskId, key = "sk-test-value") {
  return row(id, {
    status: "pending",
    task_id: taskId,
    session_key_enc: sealSecret(key),
    session_key_hash: `hash-${id}`,
    session_key_hint: "sk-t…alue",
    config: {},
    attempt_count: 0,
  });
}

function enabledTask(id = "task-1", values = {}) {
  return row(id, {
    name: "test rule",
    enabled: true,
    condition_mode: "all",
    batch_size: 1,
    check_interval_seconds: 10,
    proxy_mode: "direct",
    ...values,
  });
}

test("processOnboardingItem imports a claimed queue item and writes an event", async () => {
  const store = new MemoryStore({
    onboardingQueue: [encryptedQueue("queue-1", "task-1")],
    onboardingTasks: [enabledTask()],
  });
  const result = await processOnboardingItem({
    store,
    item: await store.get("onboardingQueue", "queue-1"),
    processItem: async ({ input }) => {
      assert.deepEqual(input.session_keys, ["sk-test-value"]);
      return { results: [{ ok: true, status: "imported", account_id: "account-1" }] };
    },
  });

  assert.equal(result.status, "imported");
  assert.equal((await store.get("onboardingQueue", "queue-1")).status, "imported");
  assert.equal((await store.get("onboardingQueue", "queue-1")).account_id, "account-1");
  const events = await store.collection("onboardingEvents");
  assert.equal(events.length, 1);
  assert.equal(events[0].status, "imported");
});

test("processOnboardingQueue honors disabled rules and leaves pending items untouched", async () => {
  const store = new MemoryStore({
    onboardingQueue: [encryptedQueue("queue-2", "task-disabled")],
    onboardingTasks: [enabledTask("task-disabled", { enabled: false })],
  });
  let called = false;
  const result = await processOnboardingQueue({
    store,
    processItem: async () => { called = true; return { ok: true }; },
  });

  assert.equal(result.processed, 0);
  assert.equal(called, false);
  assert.equal((await store.get("onboardingQueue", "queue-2")).status, "pending");
  assert.equal((await store.collection("onboardingRuns")).length, 0);
});

test("processOnboardingQueue enforces rule batch_size and availability conditions", async () => {
  const store = new MemoryStore({
    onboardingQueue: [encryptedQueue("queue-b1", "task-batch"), encryptedQueue("queue-b2", "task-batch")],
    onboardingTasks: [enabledTask("task-batch", {
      batch_size: 1,
      available_accounts_operator: "lt",
      min_available_accounts: 1,
    })],
    oauthAccounts: [],
  });
  const processed = [];
  const result = await processOnboardingQueue({
    store,
    processItem: async ({ item }) => {
      processed.push(item.id);
      return { results: [{ ok: true, status: "imported", account_id: `account-${item.id}` }] };
    },
  });

  assert.equal(result.processed, 1, "batch_size=1 should claim only one queue item per run");
  assert.equal(processed.length, 1);
  const pending = (await store.collection("onboardingQueue")).filter((item) => item.status === "pending");
  assert.equal(pending.length, 1);
});

test("processOnboardingQueue skips a rule whose availability condition is not met", async () => {
  const store = new MemoryStore({
    onboardingQueue: [encryptedQueue("queue-condition", "task-condition")],
    onboardingTasks: [enabledTask("task-condition", {
      available_accounts_operator: "gt",
      min_available_accounts: 2,
    })],
    oauthAccounts: [],
  });
  let called = false;
  const result = await processOnboardingQueue({
    store,
    processItem: async () => { called = true; return { ok: true }; },
  });

  assert.equal(result.processed, 0);
  assert.equal(called, false);
  assert.equal((await store.get("onboardingQueue", "queue-condition")).status, "pending");
});

test("processOnboardingQueue recovers stale running rows even without a valid updated_at", async () => {
  const stale = encryptedQueue("queue-stale", "task-stale");
  stale.status = "running";
  stale.updated_at = "not-a-date";
  const store = new MemoryStore({
    onboardingQueue: [stale],
    onboardingTasks: [enabledTask("task-stale")],
  });
  const result = await processOnboardingQueue({
    store,
    claimTimeoutMs: 1,
    processItem: async () => ({ results: [{ ok: true, status: "imported", account_id: "account-stale" }] }),
  });

  assert.equal(result.processed, 1);
  assert.equal((await store.get("onboardingQueue", "queue-stale")).status, "imported");
});

test("processOnboardingQueue finalizes thrown importer errors as failed", async () => {
  const store = new MemoryStore({
    onboardingQueue: [encryptedQueue("queue-throws", "task-throws")],
    onboardingTasks: [enabledTask("task-throws")],
  });
  const result = await processOnboardingQueue({
    store,
    processItem: async () => { throw new Error("upstream exploded"); },
  });

  assert.equal(result.processed, 1);
  assert.equal(result.failed, 1);
  const item = await store.get("onboardingQueue", "queue-throws");
  assert.equal(item.status, "failed");
  assert.equal(item.last_error, "upstream exploded");
});

test("processOnboardingItem retries a transient queue finalization failure", async () => {
  class FailOnceStore extends MemoryStore {
    failed = false;
    async update(name, id, updater) {
      if (name === "onboardingQueue" && !this.failed) {
        this.failed = true;
        throw new Error("transient queue write error");
      }
      return super.update(name, id, updater);
    }
  }
  const store = new FailOnceStore({
    onboardingQueue: [encryptedQueue("queue-finalize", "task-finalize")],
    onboardingTasks: [enabledTask("task-finalize")],
  });
  const result = await processOnboardingItem({
    store,
    item: await store.get("onboardingQueue", "queue-finalize"),
    processItem: async () => ({ results: [{ ok: true, status: "imported", account_id: "account-finalize" }] }),
  });

  assert.equal(result.status, "imported");
  assert.equal((await store.get("onboardingQueue", "queue-finalize")).status, "imported");
});

test("startOnboardingWorker can be ticked deterministically and stopped", async () => {
  const store = new MemoryStore({
    onboardingQueue: [encryptedQueue("queue-3", "task-3")],
    onboardingTasks: [enabledTask("task-3")],
  });
  const worker = startOnboardingWorker({
    store,
    env: { ONBOARDING_WORKER_ENABLED: "true" },
    firstDelayMs: 86_400_000,
    processItem: async () => ({ results: [{ ok: true, status: "imported", account_id: "account-3" }] }),
  });
  try {
    const result = await worker.tick();
    assert.equal(result.processed, 1);
    assert.equal(worker.status().running, true);
    assert.equal((await store.get("onboardingQueue", "queue-3")).status, "imported");
  } finally {
    await worker.stop();
  }
  assert.equal(worker.status().running, false);
});

test("global RPM uses deduplicated logs and usage rows instead of stats.rpm", async () => {
  const timestamp = new Date().toISOString();
  const store = new MemoryStore({
    onboardingQueue: [encryptedQueue("queue-rpm", "task-rpm")],
    onboardingTasks: [enabledTask("task-rpm", {
      rpm_operator: "gt",
      min_rpm: 2,
    })],
    oauthAccounts: [{ id: "account-rpm", status: "active", stats: { rpm: 9999 } }],
    logs: [{ trace_id: "same-request", created_at: timestamp }],
    usage: [
      { trace_id: "same-request", created_at: timestamp },
      { trace_id: "second-request", created_at: timestamp },
    ],
  });
  let called = 0;
  const result = await processOnboardingQueue({
    store,
    processItem: async () => { called += 1; return { results: [{ ok: true, status: "imported" }] }; },
  });

  assert.equal(result.processed, 0, "two deduplicated requests do not satisfy >2 RPM; stale stats.rpm=9999 must be ignored");
  assert.equal(called, 0);
});

test("global concurrency counts only non-expired gateway leases", async () => {
  const store = new MemoryStore({
    onboardingQueue: [encryptedQueue("queue-concurrent", "task-concurrent")],
    onboardingTasks: [enabledTask("task-concurrent", {
      request_concurrency_operator: "lt",
      request_concurrency: 2,
    })],
    oauthAccounts: [{
      id: "account-concurrent",
      status: "active",
      active_concurrency: 99,
      gateway_leases: [
        { id: "expired", expires_at: Date.now() - 1_000 },
        { id: "live", expires_at: Date.now() + 60_000 },
      ],
    }],
  });
  const result = await processOnboardingQueue({
    store,
    processItem: async () => ({ results: [{ ok: true, status: "imported" }] }),
  });

  assert.equal(result.processed, 1, "one live lease satisfies the <2 concurrency condition");
});

test("unassociated queue rows stay pending until a non-empty manual config is saved", async () => {
  const item = encryptedQueue("queue-manual", null);
  const store = new MemoryStore({ onboardingQueue: [item] });
  let called = 0;
  let result = await processOnboardingQueue({ store, processItem: async () => { called += 1; return { results: [{ ok: true, status: "imported" }] }; } });
  assert.equal(result.processed, 0);
  assert.equal((await store.get("onboardingQueue", item.id)).status, "pending");

  await store.update("onboardingQueue", item.id, (row) => ({ ...row, config: { proxy_mode: "direct" } }));
  result = await processOnboardingQueue({ store, processItem: async () => { called += 1; return { results: [{ ok: true, status: "imported" }] }; } });
  assert.equal(result.processed, 1);
  assert.equal(called, 1);
});

test("queue configuration snapshot takes precedence over later rule proxy/template values", async () => {
  const item = encryptedQueue("queue-snapshot", "task-snapshot");
  item.config = {
    proxy_mode: "direct",
    manual_proxy_id: null,
    assigned_proxy_id: null,
    cc_template_id: null,
    group_ids: ["snapshot-group"],
    account_policy: { account_type: "pro", max_rpm: 7 },
    account_options: { passthroughMaxTokens: true },
  };
  const store = new MemoryStore({
    onboardingQueue: [item],
    onboardingTasks: [enabledTask("task-snapshot", {
      proxy_mode: "manual",
      manual_proxy_id: "task-proxy",
      cc_template_id: "task-template",
      group_ids: ["task-group"],
      account_policy: { account_type: "max", max_rpm: 60 },
      account_options: { passthroughMaxTokens: false },
    })],
  });
  let captured;
  await processOnboardingQueue({
    store,
    processItem: async ({ input }) => {
      captured = input;
      return { results: [{ ok: true, status: "imported" }] };
    },
  });

  assert.equal(captured.outbound_proxy_mode, "direct");
  assert.equal(captured.outbound_proxy_id, undefined);
  assert.equal(captured.cc_template_id, null);
  assert.deepEqual(captured.group_ids, ["snapshot-group"]);
  assert.deepEqual(captured.policy, { account_type: "pro", max_rpm: 7 });
  assert.deepEqual(captured.options, { passthroughMaxTokens: true });
});

test("recovery marker onboarding_queue_id prevents a second import", async () => {
  const item = encryptedQueue("queue-recovery", "task-recovery");
  const store = new MemoryStore({
    onboardingQueue: [item],
    onboardingTasks: [enabledTask("task-recovery")],
    oauthAccounts: [{ id: "account-recovered", status: "active", onboarding_queue_id: item.id }],
  });
  let importerCalls = 0;
  const first = await processOnboardingQueue({
    store,
    processItem: async () => { importerCalls += 1; return { results: [{ ok: true, status: "imported" }] }; },
  });
  const second = await processOnboardingQueue({
    store,
    processItem: async () => { importerCalls += 1; return { results: [{ ok: true, status: "imported" }] }; },
  });

  assert.equal(first.processed, 1);
  assert.equal(second.processed, 0);
  assert.equal(importerCalls, 0, "the existing account marker is authoritative");
  assert.equal((await store.get("onboardingQueue", item.id)).account_id, "account-recovered");
  assert.equal((await store.collection("oauthAccounts")).length, 1);
});

test("worker stop drains the claimed item without consuming the rest of a batch", async () => {
  const items = [encryptedQueue("queue-drain-1", "task-drain"), encryptedQueue("queue-drain-2", "task-drain"), encryptedQueue("queue-drain-3", "task-drain")];
  const store = new MemoryStore({ onboardingQueue: items, onboardingTasks: [enabledTask("task-drain", { batch_size: 3 })] });
  let started;
  let release;
  const firstStarted = new Promise((resolve) => { started = resolve; });
  const blocked = new Promise((resolve) => { release = resolve; });
  let called = 0;
  const worker = startOnboardingWorker({
    store,
    env: { ONBOARDING_WORKER_ENABLED: "true" },
    firstDelayMs: 86_400_000,
    concurrency: 1,
    processItem: async () => {
      called += 1;
      started();
      await blocked;
      return { results: [{ ok: true, status: "imported" }] };
    },
  });
  const ticking = worker.tick();
  await firstStarted;
  const stopping = worker.stop();
  release();
  await Promise.all([ticking, stopping]);

  assert.equal(called, 1);
  assert.equal((await store.get("onboardingQueue", "queue-drain-1")).status, "imported");
  assert.equal((await store.get("onboardingQueue", "queue-drain-2")).status, "pending");
  assert.equal((await store.get("onboardingQueue", "queue-drain-3")).status, "pending");
});

test("execution events expose the console DTO and runs use supported statuses", async () => {
  const item = encryptedQueue("queue-dto", "task-dto");
  const store = new MemoryStore({ onboardingQueue: [item], onboardingTasks: [enabledTask("task-dto", { name: "DTO 规则" })] });
  const result = await processOnboardingQueue({
    store,
    processItem: async () => ({ results: [{ ok: true, status: "imported", account_id: "account-dto" }] }),
  });
  assert.equal(result.processed, 1);
  const [event] = await store.collection("onboardingEvents");
  assert.equal(event.event_type, "imported");
  assert.equal(event.outcome, "success");
  assert.equal(event.task_name, "DTO 规则");
  assert.equal(event.message, "账号导入成功");
  assert.equal(event.session_key_hint, item.session_key_hint);
  assert.equal(event.run_id, (await store.collection("onboardingRuns"))[0].id);
  const [run] = await store.collection("onboardingRuns");
  assert.equal(run.status, "succeeded");
  assert.equal(run.progress_done, 1);
  assert.equal(run.succeeded_count, 1);
  assert.equal(run.failed_count, 0);
});
