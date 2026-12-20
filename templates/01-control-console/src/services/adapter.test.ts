import test from "node:test";
import assert from "node:assert/strict";
import { createMockAdapter } from "./adapter";

test("theme changes preserve the live session, edited parameters and log filter", async () => {
  const mock = createMockAdapter();
  await mock.dispatch({ type: "draft", value: { frequency: 72 } });
  await mock.dispatch({ type: "filter", value: { level: "WARN" } });
  const before = mock.getSnapshot();
  for (const value of ["editorial", "swiss", "obsidian"] as const) {
    await mock.dispatch({ type: "theme", value });
    assert.deepEqual(mock.getSnapshot(), { ...before, theme: value });
  }
});
test("theme pack persists, rejects stale keys and works when storage is blocked", async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const data = new Map([
    ["field-console-theme-pack-v1", "invalid"],
    ["field-console-shadcn-v1", "light"],
  ]);
  try {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => data.get(k),
        setItem: (k: string, v: string) => data.set(k, v),
      },
    });
    const mock = createMockAdapter();
    assert.equal(mock.getSnapshot().theme, "obsidian");
    await mock.dispatch({ type: "theme", value: "swiss" });
    assert.equal(createMockAdapter().getSnapshot().theme, "swiss");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("storage disabled");
      },
    });
    const fresh = createMockAdapter();
    assert.equal(fresh.getSnapshot().theme, "obsidian");
    await fresh.dispatch({ type: "theme", value: "editorial" });
    assert.equal(fresh.getSnapshot().theme, "editorial");
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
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

test("sound is opt-in; slider changes, theme changes and key presses have distinct feedback", async () => {
  const calls: string[] = [];
  const mock = createMockAdapter({
    enable: async () => {
      calls.push("enabled");
    },
    play: (kind) => calls.push(kind),
    dispose: () => calls.push("disposed"),
  });
  assert.equal(mock.getSnapshot().ui.sound, false);
  await mock.dispatch({ type: "theme", value: "editorial" });
  assert.deepEqual(calls, []);
  await mock.dispatch({ type: "sound", value: true });
  await mock.dispatch({ type: "theme", value: "swiss" });
  await mock.dispatch({ type: "theme", value: "swiss" });
  for (const frequency of [41, 41])
    await mock.dispatch({
      type: "draft",
      value: { frequency },
      source: "slider",
    });
  await mock.dispatch({ type: "draft", value: { frequency: 42 } });
  await mock.dispatch({ type: "command", value: "toggle" });
  await mock.dispatch({ type: "sound", value: false });
  await mock.dispatch({ type: "theme", value: "obsidian" });
  assert.deepEqual(calls, [
    "enabled",
    "key",
    "theme",
    "tick",
    "key",
    "disposed",
  ]);
  assert.equal(mock.getSnapshot().ui.sound, false);
});
test("muting while AudioContext resumes and denied audio leave controls usable", async () => {
  let resume = () => {};
  const early = createMockAdapter({
    enable: () =>
      new Promise<void>((resolve) => {
        resume = resolve;
      }),
    play: () => assert.fail("stale sound"),
    dispose: () => {},
  });
  const enabling = early.dispatch({ type: "sound", value: true });
  await early.dispatch({ type: "sound", value: false });
  resume();
  await enabling;
  assert.equal(early.getSnapshot().ui.sound, false);
  const mock = createMockAdapter({
    enable: async () => {
      throw new Error("blocked");
    },
    play: () => assert.fail("unexpected sound"),
    dispose: () => {},
  });
  await mock.dispatch({ type: "sound", value: true });
  assert.equal(mock.getSnapshot().ui.sound, false);
  assert.match(mock.getSnapshot().ui.notice, /unavailable/);
  await mock.dispatch({ type: "draft", value: { frequency: 75 } });
  assert.equal(mock.getSnapshot().ui.draft.frequency, 75);
});
