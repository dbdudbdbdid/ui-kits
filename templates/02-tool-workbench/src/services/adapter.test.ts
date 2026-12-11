import test from "node:test";
import assert from "node:assert/strict";
import { createMockAdapter } from "./adapter";

test("normalization produces actual records, warnings and immutable history", async () => {
  const a = createMockAdapter();
  await a.dispatch({
    type: "config",
    value: {
      input: JSON.stringify([
        {
          id: " a ",
          event: "ORDER.CREATED",
          amount: 9,
          currency: "usd",
          email: "a@example.com",
        },
        {
          id: "a",
          event: "order.created",
          amount: 2,
          currency: "eur",
          email: "",
        },
      ]),
    },
  });
  const result = await a.run();
  assert.equal(result.records[0].id, "a");
  assert.equal(result.records[0].currency, "USD");
  assert.equal(result.records[0].event, "order.created");
  assert.equal(result.warnings, 1);
  assert.ok(result.records[1].issues.includes("Duplicate event ID"));
  await a.dispatch({ type: "config", value: { name: "Edited draft" } });
  assert.notEqual(a.getSnapshot().history[0].config.name, "Edited draft");
  await a.dispatch({ type: "restore", id: result.id });
  assert.equal(a.getSnapshot().result?.id, result.id);
});
test("invalid JSON fails visibly and corrected input retries successfully", async () => {
  const a = createMockAdapter();
  const previous = a.getSnapshot().history.length;
  await a.dispatch({ type: "config", value: { input: "{" } });
  await assert.rejects(a.run(), /valid JSON/);
  assert.equal(a.getSnapshot().status, "failed");
  assert.equal(a.getSnapshot().history.length, previous);
  await a.dispatch({ type: "restore", id: a.getSnapshot().history[0].id });
  const result = await a.run();
  assert.equal(result.total, 4);
});
test("cancelled and pre-aborted tasks never commit results", async () => {
  const a = createMockAdapter();
  const previous = a.getSnapshot().history.length;
  const controller = new AbortController();
  const running = a.run(controller.signal);
  controller.abort();
  await assert.rejects(running, { name: "AbortError" });
  assert.equal(a.getSnapshot().status, "cancelled");
  assert.equal(a.getSnapshot().history.length, previous);
  await assert.rejects(a.run(AbortSignal.abort()), { name: "AbortError" });
});
test("redaction removes email values and concurrent execution is rejected", async () => {
  const a = createMockAdapter();
  await a.dispatch({ type: "config", value: { mode: "redact" } });
  const running = a.run();
  await assert.rejects(a.run(), /already running/);
  const result = await running;
  assert.equal(result.records[0].email, "[redacted]");
  assert.ok(!a.formatResult(result).includes("morgan@example.com"));
});
test("record limit and empty arrays are validated, accent preview is transient", async () => {
  const a = createMockAdapter();
  const saved = a.getSnapshot().accent;
  await a.dispatch({ type: "preview-accent", value: "signal" });
  assert.equal(a.getSnapshot().accent, saved);
  await a.dispatch({ type: "accent", value: "emerald" });
  assert.equal(a.getSnapshot().ui.previewAccent, null);
  await a.dispatch({ type: "config", value: { limit: 1 } });
  await assert.rejects(a.run(), /record limit/);
  await a.dispatch({ type: "config", value: { input: "[]" } });
  await assert.rejects(a.run(), /at least one/);
});
