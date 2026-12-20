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
test("record limit and empty arrays are validated", async () => {
  const a = createMockAdapter();
  await a.dispatch({ type: "config", value: { limit: 1 } });
  await assert.rejects(a.run(), /record limit/);
  await a.dispatch({ type: "config", value: { input: "[]" } });
  await assert.rejects(a.run(), /at least one/);
});

test("theme changes keep the draft, selection, history and active run intact", async () => {
  const a = createMockAdapter();
  await a.dispatch({ type: "config", value: { name: "Trial" } });
  await a.dispatch({ type: "tab", value: "logs" });
  const { history, config, ui } = a.getSnapshot();
  const running = a.run();
  for (const value of ["editorial", "swiss", "obsidian"] as const) {
    await a.dispatch({ type: "theme", value });
    const s = a.getSnapshot();
    assert.equal(s.theme, value);
    assert.equal(s.config, config);
    assert.equal(s.ui, ui);
    assert.equal(s.history, history);
    assert.equal(s.status, "running");
  }
  assert.equal((await running).name, "Trial");
});
test("packs use a separate key, ignore stale preferences and tolerate blocked storage", async () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map([
    ["field-console-theme-pack-v1", "swiss"],
    ["tool-workbench-theme-pack-v1", "light"],
  ]);
  try {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });
    const a = createMockAdapter();
    assert.equal(a.getSnapshot().theme, "obsidian");
    await a.dispatch({ type: "theme", value: "editorial" });
    assert.equal(createMockAdapter().getSnapshot().theme, "editorial");
    assert.equal(values.get("field-console-theme-pack-v1"), "swiss");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("blocked");
      },
    });
    const b = createMockAdapter();
    assert.equal(b.getSnapshot().theme, "obsidian");
    await b.dispatch({ type: "theme", value: "swiss" });
    assert.equal(b.getSnapshot().theme, "swiss");
  } finally {
    if (old) Object.defineProperty(globalThis, "localStorage", old);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});

test("an invalid record limit reopens the precise field without changing history", async () => {
  const a = createMockAdapter();
  const initial = a.getSnapshot().history;
  await a.dispatch({ type: "config", value: { limit: 0 } });
  await a.dispatch({ type: "toggle", key: "advancedOpen", value: false });
  await assert.rejects(a.run(), /Record limit/);
  assert.equal(a.getSnapshot().errorField, "limit");
  assert.equal(a.getSnapshot().ui.advancedOpen, true);
  assert.equal(a.getSnapshot().history, initial);
  await a.dispatch({ type: "config", value: { limit: a.recordLimit.max } });
  assert.equal(a.getSnapshot().errorField, null);
});
