import test from "node:test";
import assert from "node:assert/strict";
import { createMockAdapter } from "./adapter";
test("queries intersect search/status and pagination is clamped after filtering", async () => {
  const a = createMockAdapter();
  await a.dispatch({ type: "query", value: { pageIndex: 1, pageSize: 8 } });
  assert.equal(a.getSnapshot().query.pageIndex, 1);
  await a.dispatch({ type: "query", value: { pageIndex: 999 } });
  assert.equal(a.getSnapshot().query.pageIndex, a.getSnapshot().pageCount - 1);
  await a.dispatch({
    type: "query",
    value: { status: "failed", search: "api.northstar.dev" },
  });
  const s = a.getSnapshot();
  assert.equal(s.query.pageIndex, 0);
  assert.ok(s.matching > 0);
  assert.ok(
    s.rows.every(
      (r) => r.status === "failed" && r.endpoint.includes("northstar"),
    ),
  );
  await a.dispatch({ type: "query", value: { search: "no-matching-record" } });
  assert.equal(a.getSnapshot().rows.length, 0);
  assert.equal(a.getSnapshot().pageCount, 1);
});
test("sorting and cross-page selection are controlled by the adapter", async () => {
  const a = createMockAdapter();
  await a.dispatch({
    type: "query",
    value: { sorting: [{ id: "duration", desc: false }] },
  });
  let s = a.getSnapshot();
  assert.ok(s.rows.every((r, i) => !i || r.duration >= s.rows[i - 1].duration));
  const first = s.rows[0].id;
  await a.dispatch({ type: "selection", ids: [first, "missing"] });
  await a.dispatch({ type: "query", value: { pageIndex: 1 } });
  assert.deepEqual(a.getSnapshot().selectedIds, [first]);
  await a.dispatch({ type: "query", value: { status: "pending" } });
  assert.deepEqual(a.getSnapshot().selectedIds, []);
});
test("bulk retry only changes eligible selections and increments attempts", async () => {
  const a = createMockAdapter();
  await a.dispatch({ type: "query", value: { status: "failed" } });
  const row = a.getSnapshot().rows[0];
  await a.dispatch({ type: "selection", ids: [row.id] });
  assert.equal(await a.retry(), 1);
  await a.dispatch({ type: "detail", id: row.id });
  const s = a.getSnapshot();
  assert.equal(s.detail?.status, "delivered");
  assert.equal(s.detail?.attempts, row.attempts + 1);
  assert.deepEqual(s.selectedIds, []);
});
test("invalid edits preserve authoritative rows, successful save commits, dirty close confirms", async () => {
  const a = createMockAdapter();
  const row = a.getSnapshot().rows[0];
  await a.dispatch({ type: "detail", id: row.id });
  await a.dispatch({
    type: "draft",
    value: { endpoint: "javascript:alert(1)" },
  });
  await assert.rejects(a.save(), /HTTP/);
  assert.equal(a.getSnapshot().detail?.endpoint, row.endpoint);
  await a.dispatch({ type: "close-detail" });
  assert.equal(a.getSnapshot().ui.discardOpen, true);
  await a.dispatch({ type: "discard", confirm: false });
  assert.equal(a.getSnapshot().ui.detailOpen, true);
  await a.dispatch({
    type: "draft",
    value: {
      endpoint: "https://new.example.com/hooks",
      owner: "operator@example.com",
      notes: "Updated route",
    },
  });
  const updated = await a.save();
  assert.equal(updated.endpoint, "https://new.example.com/hooks");
  assert.equal(a.getSnapshot().ui.draftDirty, false);
});
test("abort prevents save/refresh commits and always releases pending state", async () => {
  const a = createMockAdapter();
  const row = a.getSnapshot().rows[0];
  await a.dispatch({ type: "detail", id: row.id });
  await a.dispatch({ type: "draft", value: { notes: "Should not commit" } });
  const c = new AbortController(),
    save = a.save(c.signal);
  c.abort();
  await assert.rejects(save, { name: "AbortError" });
  assert.equal(a.getSnapshot().pending, "");
  assert.equal(a.getSnapshot().detail?.notes, row.notes);
  const before = a.getSnapshot().updatedAt;
  await assert.rejects(a.refresh(AbortSignal.abort()), { name: "AbortError" });
  assert.equal(a.getSnapshot().updatedAt, before);
});
test("time ranges change true aggregates; export includes filtered rows and escapes formulas", async () => {
  const a = createMockAdapter();
  const before = a.getSnapshot().metrics[0].value;
  await a.dispatch({ type: "range", value: "7d" });
  assert.equal(a.getSnapshot().trend.length, 7);
  assert.ok(a.getSnapshot().metrics[0].value < before);
  const row = a.getSnapshot().rows[0];
  await a.dispatch({ type: "detail", id: row.id });
  await a.dispatch({
    type: "draft",
    value: {
      endpoint: "https://example.com/hooks",
      owner: "=value@example.com",
    },
  });
  await a.save();
  await a.dispatch({ type: "query", value: { search: row.id } });
  const csv = a.exportCsv();
  assert.equal(csv.split("\r\n").length, 2);
  assert.ok(csv.includes("'=value@example.com"));
});

test("changing theme preserves the time range, query, selection and unsaved edits", async () => {
  const a = createMockAdapter();
  await a.dispatch({ type: "range", value: "7d" });
  await a.dispatch({
    type: "query",
    value: { status: "failed", sorting: [{ id: "duration", desc: true }] },
  });
  const id = a.getSnapshot().rows[0].id;
  await a.dispatch({ type: "selection", ids: [id] });
  await a.dispatch({ type: "detail", id });
  await a.dispatch({ type: "draft", value: { notes: "In review" } });
  const initial = a.getSnapshot();
  for (const value of ["editorial", "swiss", "obsidian"] as const) {
    await a.dispatch({ type: "theme", value });
    assert.deepEqual(a.getSnapshot(), { ...initial, theme: value });
  }
});
test("pack preference is local to this dashboard and works when storage is unavailable", async () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map([
    ["field-console-theme-pack-v1", "editorial"],
    ["data-dashboard-theme-pack-v1", "dark"],
  ]);
  try {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => values.get(k) ?? null,
        setItem: (k: string, v: string) => values.set(k, v),
      },
    });
    const a = createMockAdapter();
    assert.equal(a.getSnapshot().theme, "obsidian");
    await a.dispatch({ type: "theme", value: "swiss" });
    assert.equal(createMockAdapter().getSnapshot().theme, "swiss");
    assert.equal(values.get("field-console-theme-pack-v1"), "editorial");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        throw new Error("blocked");
      },
    });
    const b = createMockAdapter();
    assert.equal(b.getSnapshot().theme, "obsidian");
    await b.dispatch({ type: "theme", value: "editorial" });
    assert.equal(b.getSnapshot().theme, "editorial");
  } finally {
    if (old) Object.defineProperty(globalThis, "localStorage", old);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
