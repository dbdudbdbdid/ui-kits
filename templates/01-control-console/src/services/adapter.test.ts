import test from "node:test";
import assert from "node:assert/strict";
import { createMockAdapter } from "./adapter";

test("accent preview stays transient and committing an accent clears preview", async () => {
  const mock = createMockAdapter();
  const original = mock.getSnapshot().accent;
  await mock.dispatch({ type: "preview-accent", value: "signal" });
  assert.equal(mock.getSnapshot().accent, original);
  assert.equal(mock.getSnapshot().ui.previewAccent, "signal");
  await mock.dispatch({ type: "preview-accent", value: null });
  assert.equal(mock.getSnapshot().accent, original);
  await mock.dispatch({ type: "accent", value: "emerald" });
  assert.equal(mock.getSnapshot().accent, "emerald");
  assert.equal(mock.getSnapshot().ui.previewAccent, null);
  assert.equal(mock.accentPresets.length, 4);
});

test("UI command dispatch preserves failed drafts and releases the busy state", async () => {
  const mock = createMockAdapter();
  await mock.dispatch({ type: "draft", value: { frequency: 60 } });
  await mock.dispatch({ type: "simulate", value: true });
  const applying = mock.dispatch({ type: "command", value: "apply" });
  assert.equal(mock.getSnapshot().ui.pending, "apply");
  await applying;
  assert.equal(mock.getSnapshot().parameters.frequency, 30);
  assert.equal(mock.getSnapshot().ui.draft.frequency, 60);
  assert.match(mock.getSnapshot().ui.error, /acknowledge/);
  assert.equal(mock.getSnapshot().ui.pending, "");
  await mock.dispatch({ type: "command", value: "apply" });
  assert.equal(mock.getSnapshot().parameters.frequency, 60);
  assert.equal(mock.getSnapshot().ui.error, "");
  await mock.dispatch({ type: "confirm", value: "emergency" });
  await mock.dispatch({ type: "command", value: "emergency" });
  assert.equal(mock.getSnapshot().run, "halted");
  assert.equal(mock.getSnapshot().ui.confirmation, null);
});

test("disconnect rejects commands; reconnect returns idle then starts", async () => {
  const mock = createMockAdapter();
  await mock.disconnect();
  await assert.rejects(mock.start(), /disconnected/);
  assert.equal(mock.getSnapshot().run, "idle");
  await mock.connect();
  assert.equal(mock.getSnapshot().connection, "connected");
  assert.equal(mock.getSnapshot().run, "idle");
  await mock.start();
  assert.equal(mock.getSnapshot().run, "running");
});
test("invalid and failed applies retain authoritative values; retry succeeds", async () => {
  const mock = createMockAdapter();
  const original = mock.getSnapshot().parameters;
  await assert.rejects(mock.apply({ ...original, gain: 99 }), /Sensor gain/);
  mock.setFailureSimulation(true);
  await assert.rejects(
    mock.apply({ ...original, frequency: 60 }),
    /acknowledge/,
  );
  assert.deepEqual(mock.getSnapshot().parameters, original);
  assert.equal(mock.getSnapshot().failNext, false);
  await mock.apply({ ...original, frequency: 60 });
  assert.equal(mock.getSnapshot().parameters.frequency, 60);
  assert.equal(mock.getSnapshot().revision, 2);
});
test("emergency stop latches until reset and restores defaults", async () => {
  const mock = createMockAdapter();
  await mock.emergencyStop();
  await assert.rejects(mock.start(), /latched/);
  await mock.disconnect();
  await mock.connect();
  assert.equal(mock.getSnapshot().run, "halted");
  await assert.rejects(mock.stop(), /latched/);
  await mock.reset();
  assert.equal(mock.getSnapshot().run, "idle");
  assert.equal(mock.getSnapshot().telemetry.samples, 0);
  await mock.start();
  assert.equal(mock.getSnapshot().run, "running");
});
test("aborted connection cleans transitional state; aborted apply does not commit", async () => {
  const mock = createMockAdapter();
  const controller = new AbortController();
  const connection = mock.connect(controller.signal);
  assert.equal(mock.getSnapshot().connection, "connecting");
  controller.abort();
  await assert.rejects(connection, { name: "AbortError" });
  assert.equal(mock.getSnapshot().connection, "disconnected");
  await mock.connect();
  const aborted = new AbortController();
  aborted.abort();
  await assert.rejects(
    mock.apply(
      { ...mock.getSnapshot().parameters, frequency: 50 },
      aborted.signal,
    ),
    { name: "AbortError" },
  );
  assert.equal(mock.getSnapshot().parameters.frequency, 30);
});
test("log filtering intersects level and case-insensitive text; clear empties history", async () => {
  const mock = createMockAdapter();
  const logs = mock.filterLogs(mock.getSnapshot().logs, {
    level: "WARN",
    query: "CLOCK",
  });
  assert.equal(logs.length, 1);
  assert.equal(logs[0].level, "WARN");
  await mock.clearLogs();
  assert.equal(mock.getSnapshot().logs.length, 0);
});
