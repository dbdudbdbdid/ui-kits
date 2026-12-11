import type {
  AccentPreset,
  DashboardAdapter,
  Delivery,
  DeliveryDraft,
  Metric,
  Query,
  Snapshot,
  SortKey,
  TimeRange,
  TrendPoint,
} from "./contracts";
const preferenceKey = "data-dashboard";
const DAY = 86400000;
export function createMockAdapter(): DashboardAdapter {
  const accentPresets = [
    { value: "cobalt", label: "Cobalt", light: "#2563eb", dark: "#3b82f6" },
    { value: "signal", label: "Signal", light: "#ea580c", dark: "#f97316" },
    { value: "emerald", label: "Emerald", light: "#059669", dark: "#10b981" },
    { value: "mono", label: "Monochrome", light: "#18181b", dark: "#e4e4e7" },
  ] as const;
  const statuses = ["delivered", "pending", "failed"] as const;
  const ranges = [
    { value: "7d", label: "7 days" },
    { value: "30d", label: "30 days" },
    { value: "90d", label: "90 days" },
  ] as const;
  const now = Date.now(),
    end = new Date(now).setUTCHours(0, 0, 0, 0);
  const series: TrendPoint[] = Array.from({ length: 180 }, (_, i) => ({
    date: end - (179 - i) * DAY,
    delivered: Math.round(
      4200 + i * 12 + Math.sin(i * 0.6) * 900 + Math.cos(i * 0.21) * 550,
    ),
    failed: Math.round(8 + (Math.sin(i * 0.45) + 1) * 12),
    latency: Math.round(165 + Math.sin(i * 0.35) * 16 + (i < 90 ? 14 : 0)),
    routes: 12 + Math.floor(i / 30),
  }));
  const endpoints = [
    "api.northstar.dev/hooks/orders",
    "events.meridian.io/v1/ingest",
    "hooks.acme.tools/payments",
    "sync.atlas.app/webhooks",
    "events.kinetic.dev/commerce",
    "api.orbit.so/events",
  ];
  const events = [
    "order.created",
    "payment.succeeded",
    "customer.updated",
    "invoice.finalized",
    "subscription.updated",
    "order.refunded",
  ];
  let records: Delivery[] = Array.from({ length: 86 }, (_, i) => ({
    id: `evt_${String(82419 - i)}`,
    endpoint: `https://${endpoints[i % endpoints.length]}`,
    event: events[(i * 5) % events.length],
    status: i % 11 === 2 ? "failed" : i % 9 === 4 ? "pending" : "delivered",
    duration: i % 11 === 2 ? 5000 : 82 + ((i * 37) % 218),
    attempts: i % 11 === 2 ? 3 : i % 7 === 0 ? 2 : 1,
    region: ["eu-west-1", "us-east-1", "ap-southeast-1"][i % 3],
    owner: ["morgan@northstar.dev", "avery@meridian.io", "riley@acme.tools"][
      i % 3
    ],
    notes:
      i % 11 === 2
        ? "Destination timed out. Review the endpoint before retrying."
        : "",
    createdAt: now - i * 187000 - 45000,
  }));
  let theme: Snapshot["theme"] = "dark",
    accent: AccentPreset = "cobalt";
  try {
    if (localStorage.getItem(`${preferenceKey}-shadcn-v1`) === "light")
      theme = "light";
    const saved = localStorage.getItem(`${preferenceKey}-accent-v1`);
    if (accentPresets.some((p) => p.value === saved))
      accent = saved as AccentPreset;
  } catch {
    /* Preferences are optional. */
  }
  const initialQuery: Query = {
    search: "",
    status: "all",
    sorting: [{ id: "createdAt", desc: true }],
    pageIndex: 0,
    pageSize: 8,
  };
  let state: Snapshot = {
    theme,
    accent,
    range: "30d",
    trend: [],
    metrics: [],
    rows: [],
    total: records.length,
    matching: records.length,
    query: { ...initialQuery },
    pageCount: 1,
    selectedIds: [],
    retryable: 0,
    detail: null,
    draft: null,
    editError: "",
    error: "",
    notice: "",
    pending: "",
    updatedAt: now,
    ui: {
      previewAccent: null,
      sidebarOpen: false,
      detailOpen: false,
      discardOpen: false,
      draftDirty: false,
    },
  };
  const listeners = new Set<() => void>(),
    controllers = new Set<AbortController>();
  const collator = new Intl.Collator("en", {
    numeric: true,
    sensitivity: "base",
  });
  const rangeDays = (range: TimeRange) => Number.parseInt(range, 10);
  function matchingRows() {
    const { query: q } = state,
      search = q.search.toLowerCase().trim();
    const filtered = records.filter(
      (row) =>
        (q.status === "all" || row.status === q.status) &&
        (!search ||
          [row.id, row.endpoint, row.event, row.owner, row.region].some(
            (value) => value.toLowerCase().includes(search),
          )),
    );
    return [...filtered].sort((a, b) => {
      for (const sort of q.sorting) {
        const av = a[sort.id],
          bv = b[sort.id];
        const n =
          typeof av === "number" && typeof bv === "number"
            ? av - bv
            : collator.compare(String(av), String(bv));
        if (n) return sort.desc ? -n : n;
      }
      return collator.compare(a.id, b.id);
    });
  }
  function derive() {
    const filtered = matchingRows(),
      count = Math.max(1, Math.ceil(filtered.length / state.query.pageSize));
    const pageIndex = Math.min(state.query.pageIndex, count - 1),
      query = { ...state.query, pageIndex };
    const days = rangeDays(state.range),
      trend = series.slice(-days),
      before = series.slice(-days * 2, -days);
    const sum = (points: TrendPoint[], key: "delivered" | "failed") =>
      points.reduce((n, p) => n + p[key], 0);
    const volume = sum(trend, "delivered"),
      priorVolume = sum(before, "delivered");
    const rate = (volume / (volume + sum(trend, "failed"))) * 100,
      priorRate = (priorVolume / (priorVolume + sum(before, "failed"))) * 100;
    const average = (points: TrendPoint[]) =>
      points.reduce((n, p) => n + p.latency, 0) / points.length;
    const latency = Math.round(average(trend)),
      priorLatency = average(before),
      routes = trend.at(-1)!.routes,
      priorRoutes = before.at(-1)!.routes;
    const metrics: Metric[] = [
      {
        key: "volume",
        label: "Delivered events",
        value: volume,
        unit: "events",
        change: (volume / priorVolume - 1) * 100,
        positive: volume >= priorVolume,
        history: trend.map((p) => ({ value: p.delivered })),
      },
      {
        key: "rate",
        label: "Delivery success",
        value: rate,
        unit: "%",
        change: rate - priorRate,
        positive: rate >= priorRate,
        history: trend.map((p) => ({
          value: (p.delivered / (p.delivered + p.failed)) * 100,
        })),
      },
      {
        key: "latency",
        label: "Avg. latency",
        value: latency,
        unit: "ms",
        change: (latency / priorLatency - 1) * 100,
        positive: latency <= priorLatency,
        history: trend.map((p) => ({ value: p.latency })),
      },
      {
        key: "routes",
        label: "Active routes",
        value: routes,
        unit: "routes",
        change: routes - priorRoutes,
        positive: routes >= priorRoutes,
        history: trend.map((p) => ({ value: p.routes })),
      },
    ];
    const selectedIds = state.selectedIds.filter((id) =>
      records.some((row) => row.id === id),
    );
    state = {
      ...state,
      query,
      rows: filtered.slice(
        pageIndex * query.pageSize,
        (pageIndex + 1) * query.pageSize,
      ),
      matching: filtered.length,
      total: records.length,
      pageCount: count,
      selectedIds,
      retryable: records.filter(
        (row) => selectedIds.includes(row.id) && row.status !== "delivered",
      ).length,
      trend,
      metrics,
    };
  }
  derive();
  const emit = (patch: Partial<Snapshot>) => {
    state = { ...state, ...patch };
    derive();
    listeners.forEach((listener) => listener());
  };
  const ui = (patch: Partial<Snapshot["ui"]>) =>
    emit({ ui: { ...state.ui, ...patch } });
  const persist = (key: string, value: string) => {
    try {
      localStorage.setItem(`${preferenceKey}-${key}`, value);
    } catch {
      /* Session preferences still work. */
    }
  };
  async function operation<T>(
    kind: Snapshot["pending"],
    signal: AbortSignal | undefined,
    work: () => T,
  ): Promise<T> {
    if (signal?.aborted)
      throw new DOMException("Operation cancelled", "AbortError");
    if (state.pending)
      throw new Error("Another operation is pending. Wait for it to finish.");
    const own = new AbortController();
    controllers.add(own);
    const abort = () => own.abort();
    signal?.addEventListener("abort", abort, { once: true });
    emit({ pending: kind, error: "", notice: "" });
    try {
      await new Promise<void>((resolve, reject) => {
        const stop = () => {
          clearTimeout(timer);
          own.signal.removeEventListener("abort", stop);
          reject(new DOMException("Operation cancelled", "AbortError"));
        };
        const timer = setTimeout(() => {
          own.signal.removeEventListener("abort", stop);
          resolve();
        }, 320);
        own.signal.addEventListener("abort", stop, { once: true });
      });
      if (own.signal.aborted)
        throw new DOMException("Operation cancelled", "AbortError");
      return work();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Operation failed. Please retry.";
      if (!(error instanceof DOMException && error.name === "AbortError"))
        emit({ error: message });
      throw error;
    } finally {
      controllers.delete(own);
      signal?.removeEventListener("abort", abort);
      emit({ pending: "" });
    }
  }
  function closeDetail() {
    emit({
      detail: null,
      draft: null,
      editError: "",
      ui: {
        ...state.ui,
        detailOpen: false,
        discardOpen: false,
        draftDirty: false,
      },
    });
  }
  function draftFor(row: Delivery): DeliveryDraft {
    return {
      endpoint: row.endpoint,
      owner: row.owner,
      status: row.status,
      notes: row.notes,
    };
  }
  const api: DashboardAdapter = {
    pageSizes: [8, 16, 32],
    accentPresets,
    statuses,
    ranges,
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) controllers.forEach((c) => c.abort());
      };
    },
    async refresh(signal) {
      await operation("refresh", signal, () =>
        emit({
          updatedAt: Date.now(),
          notice: "Delivery data refreshed from the local mock adapter.",
        }),
      );
    },
    async save(signal) {
      const draft = state.draft ? { ...state.draft } : null,
        id = state.detail?.id;
      if (!draft || !id) throw new Error("Open a delivery before saving.");
      try {
        const endpoint = new URL(draft.endpoint);
        if (!["http:", "https:"].includes(endpoint.protocol)) throw new Error();
      } catch {
        emit({ editError: "Enter a valid HTTP or HTTPS endpoint URL." });
        throw new Error("Enter a valid HTTP or HTTPS endpoint URL.");
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.owner)) {
        emit({ editError: "Enter a valid owner email address." });
        throw new Error("Enter a valid owner email address.");
      }
      if (!statuses.includes(draft.status) || draft.notes.length > 500) {
        emit({
          editError:
            "Choose a valid status and keep notes within 500 characters.",
        });
        throw new Error("Invalid delivery draft.");
      }
      return operation("save", signal, () => {
        const current = records.find((row) => row.id === id);
        if (!current)
          throw new Error("This delivery no longer exists. Refresh the table.");
        const updated = {
          ...current,
          ...draft,
          endpoint: draft.endpoint.trim(),
          owner: draft.owner.trim(),
        };
        records = records.map((row) => (row.id === id ? updated : row));
        emit({
          detail: updated,
          draft: draftFor(updated),
          editError: "",
          notice: `Saved ${id}.`,
          ui: { ...state.ui, draftDirty: false },
        });
        return updated;
      });
    },
    async retry(signal) {
      const ids = records
        .filter(
          (row) =>
            state.selectedIds.includes(row.id) && row.status !== "delivered",
        )
        .map((row) => row.id);
      if (!ids.length)
        throw new Error("Select pending or failed deliveries to retry.");
      return operation("retry", signal, () => {
        records = records.map((row) =>
          ids.includes(row.id)
            ? {
                ...row,
                status: "delivered",
                attempts: row.attempts + 1,
                duration: 140 + row.attempts * 12,
                notes: "Retry acknowledged by the mock endpoint.",
              }
            : row,
        );
        emit({
          selectedIds: [],
          notice: `Retried ${ids.length} ${ids.length === 1 ? "delivery" : "deliveries"} successfully.`,
        });
        return ids.length;
      });
    },
    exportCsv(selectedOnly = false) {
      const rows = selectedOnly
        ? records.filter((row) => state.selectedIds.includes(row.id))
        : matchingRows();
      const cell = (value: unknown) => {
        const text = String(value);
        return `"${(/^[=+\-@\t\r\n]/.test(text) ? "'" : "") + text.replaceAll('"', '""')}"`;
      };
      return [
        [
          "ID",
          "Endpoint",
          "Event",
          "Status",
          "Latency ms",
          "Attempts",
          "Region",
          "Owner",
          "Created at",
        ],
        ...rows.map((row) => [
          row.id,
          row.endpoint,
          row.event,
          row.status,
          row.duration,
          row.attempts,
          row.region,
          row.owner,
          new Date(row.createdAt).toISOString(),
        ]),
      ]
        .map((row) => row.map(cell).join(","))
        .join("\r\n");
    },
    async dispatch(action, signal) {
      if (signal?.aborted) return;
      switch (action.type) {
        case "theme": {
          const theme = state.theme === "dark" ? "light" : "dark";
          emit({ theme });
          persist("shadcn-v1", theme);
          break;
        }
        case "accent":
          if (accentPresets.some((p) => p.value === action.value)) {
            emit({ accent: action.value });
            ui({ previewAccent: null });
            persist("accent-v1", action.value);
          }
          break;
        case "preview-accent":
          ui({ previewAccent: action.value });
          break;
        case "sidebar":
          ui({ sidebarOpen: action.value });
          break;
        case "range":
          if (ranges.some((range) => range.value === action.value))
            emit({ range: action.value });
          break;
        case "query": {
          const value = action.value;
          const allowed: SortKey[] = [
            "endpoint",
            "event",
            "status",
            "duration",
            "createdAt",
          ];
          const sorting = value.sorting
            ?.filter((item) => allowed.includes(item.id))
            .slice(0, 1);
          emit({
            query: {
              ...state.query,
              ...value,
              ...(sorting ? { sorting } : {}),
              pageIndex:
                value.search !== undefined ||
                value.status !== undefined ||
                value.sorting !== undefined ||
                (value.pageSize !== undefined &&
                  value.pageSize !== state.query.pageSize)
                  ? 0
                  : Math.max(0, value.pageIndex ?? state.query.pageIndex),
              pageSize: [8, 16, 32].includes(
                value.pageSize ?? state.query.pageSize,
              )
                ? (value.pageSize ?? state.query.pageSize)
                : 8,
            },
            ...(value.search !== undefined || value.status !== undefined
              ? { selectedIds: [] }
              : {}),
          });
          break;
        }
        case "reset-query":
          emit({ query: { ...initialQuery }, selectedIds: [] });
          break;
        case "selection":
          emit({
            selectedIds: [...new Set(action.ids)].filter((id) =>
              records.some((row) => row.id === id),
            ),
          });
          break;
        case "detail": {
          const detail = records.find((row) => row.id === action.id);
          if (detail && !state.pending)
            emit({
              detail,
              draft: draftFor(detail),
              editError: "",
              ui: { ...state.ui, detailOpen: true, draftDirty: false },
            });
          break;
        }
        case "close-detail":
          if (!state.pending) {
            if (state.ui.draftDirty) ui({ discardOpen: true });
            else closeDetail();
          }
          break;
        case "discard":
          if (action.confirm) closeDetail();
          else ui({ discardOpen: false });
          break;
        case "draft":
          if (state.draft && !state.pending) {
            const draft = { ...state.draft, ...action.value };
            emit({
              draft,
              editError: "",
              ui: {
                ...state.ui,
                draftDirty:
                  JSON.stringify(draft) !==
                  JSON.stringify(draftFor(state.detail!)),
              },
            });
          }
          break;
        case "save":
          try {
            await api.save(signal);
          } catch {
            /* Recoverable errors are already exposed. */
          }
          break;
        case "refresh":
          try {
            await api.refresh(signal);
          } catch {
            /* Published request state. */
          }
          break;
        case "retry":
          try {
            await api.retry(signal);
          } catch (error) {
            emit({
              error: error instanceof Error ? error.message : "Retry failed.",
            });
          }
          break;
        case "export": {
          try {
            const csv = api.exportCsv(action.selectedOnly);
            const url = URL.createObjectURL(
              new Blob([csv], { type: "text/csv;charset=utf-8" }),
            );
            const link = document.createElement("a");
            link.href = url;
            link.download = action.selectedOnly
              ? "selected-deliveries.csv"
              : "deliveries.csv";
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 0);
            emit({ notice: "Delivery records exported as CSV." });
          } catch {
            emit({ error: "Export failed. Allow downloads and retry." });
          }
          break;
        }
        case "dismiss":
          emit({ notice: "", error: "" });
          break;
      }
    },
  };
  return api;
}
export const adapter = createMockAdapter();
