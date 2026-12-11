import type {
  AccentPreset,
  HistoryEntry,
  ResultRecord,
  Snapshot,
  TaskConfig,
  TaskResult,
  WorkbenchAdapter,
} from "./contracts";

const preferenceKey = "tool-workbench";
const example = JSON.stringify(
  [
    {
      id: "evt_2041",
      event: "order.created",
      amount: 249.9,
      currency: "usd",
      email: "morgan@example.com",
    },
    {
      id: "evt_2042",
      event: "order.refunded",
      amount: 89,
      currency: "eur",
      email: "avery@example.com",
    },
    {
      id: "evt_2043",
      event: "order.created",
      amount: 415,
      currency: "usd",
      email: "",
    },
    {
      id: "evt_2044",
      event: "order.updated",
      amount: 129.5,
      currency: "gbp",
      email: "riley@example.com",
    },
  ],
  null,
  2,
);
const defaults: TaskConfig = {
  name: "Commerce event batch",
  mode: "normalize",
  input: example,
  trim: true,
  requireEmail: true,
  limit: 100,
};
export function createMockAdapter(): WorkbenchAdapter {
  const accentPresets = [
    { value: "cobalt", label: "Cobalt", light: "#2563eb", dark: "#3b82f6" },
    { value: "signal", label: "Signal", light: "#ea580c", dark: "#f97316" },
    { value: "emerald", label: "Emerald", light: "#059669", dark: "#10b981" },
    { value: "mono", label: "Monochrome", light: "#18181b", dark: "#e4e4e7" },
  ] as const;
  const modes = [
    {
      value: "normalize",
      label: "Normalize events",
      description: "Normalize event names, currency codes and whitespace.",
    },
    {
      value: "validate",
      label: "Validate schema",
      description: "Inspect records without changing field values.",
    },
    {
      value: "redact",
      label: "Redact contact data",
      description: "Normalize records and remove email addresses.",
    },
  ] as const;
  function process(
    config: TaskConfig,
    id: string,
    duration: number,
  ): TaskResult {
    if (!config.name.trim())
      throw new Error("Enter a task name before running.");
    if (
      !Number.isInteger(config.limit) ||
      config.limit < 1 ||
      config.limit > 1000
    )
      throw new Error("Record limit must be an integer between 1 and 1,000.");
    let parsed: unknown;
    try {
      parsed = JSON.parse(config.input);
    } catch {
      throw new Error(
        "Input is not valid JSON. Check quotes, commas and brackets, then run again.",
      );
    }
    if (!Array.isArray(parsed))
      throw new Error("Expected a JSON array of event objects.");
    if (!parsed.length)
      throw new Error("Add at least one event object to the input array.");
    if (parsed.length > config.limit)
      throw new Error(
        `Input contains ${parsed.length} records. Increase the record limit or split the batch.`,
      );
    const seen = new Set<string>();
    const records: ResultRecord[] = parsed.map(
      (value: unknown, index: number) => {
        if (!value || typeof value !== "object" || Array.isArray(value))
          throw new Error(`Record ${index + 1} must be an object.`);
        const row = value as Record<string, unknown>;
        const text = (key: string) => {
          const v = typeof row[key] === "string" ? (row[key] as string) : "";
          return config.trim && config.mode !== "validate" ? v.trim() : v;
        };
        const id = text("id");
        const event = text("event");
        const email = text("email");
        const currency = text("currency");
        const issues: string[] = [];
        if (!id) issues.push("Missing event ID");
        if (seen.has(id)) issues.push("Duplicate event ID");
        seen.add(id);
        if (!event) issues.push("Missing event type");
        if (
          typeof row.amount !== "number" ||
          !Number.isFinite(row.amount) ||
          row.amount < 0
        )
          issues.push("Amount must be a non-negative number");
        if (!/^[a-z]{3}$/i.test(currency))
          issues.push("Currency must contain three letters");
        if (config.requireEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
          issues.push("Missing or invalid contact email");
        return {
          id: id || `row_${index + 1}`,
          event: config.mode === "validate" ? event : event.toLowerCase(),
          email: config.mode === "redact" && email ? "[redacted]" : email,
          amount:
            typeof row.amount === "number" && Number.isFinite(row.amount)
              ? row.amount
              : 0,
          currency:
            config.mode === "validate" ? currency : currency.toUpperCase(),
          status: issues.length ? "warning" : "valid",
          issues,
        };
      },
    );
    const warnings = records.filter((r) => r.status === "warning").length;
    return {
      id,
      name: config.name.trim(),
      mode: config.mode,
      completedAt: Date.now(),
      duration,
      records,
      total: records.length,
      valid: records.length - warnings,
      warnings,
    };
  }
  let theme: Snapshot["theme"] = "dark",
    accent: AccentPreset = "cobalt";
  try {
    if (localStorage.getItem(`${preferenceKey}-shadcn-v1`) === "light")
      theme = "light";
    const saved = localStorage.getItem(`${preferenceKey}-accent-v1`);
    if (accentPresets.some((p) => p.value === saved))
      accent = saved as AccentPreset;
  } catch {
    /* Storage is optional. */
  }
  const initial = process(defaults, "run_0184", 842);
  initial.completedAt -= 94000;
  const history: HistoryEntry[] = [
    { id: initial.id, config: { ...defaults }, result: initial },
  ];
  let logId = 0,
    runId = 184;
  const log = (level: "INFO" | "WARN" | "ERROR", message: string) => ({
    id: ++logId,
    timestamp: Date.now(),
    level,
    message,
  });
  let state: Snapshot = {
    theme,
    accent,
    config: { ...defaults },
    status: "succeeded",
    result: initial,
    logs: [
      log("INFO", "Loaded commerce event batch · 4 records"),
      log("INFO", "Normalized currency codes and event names"),
      log("WARN", "evt_2043 · Missing or invalid contact email"),
      log("INFO", "Completed · 3 valid records, 1 warning"),
    ],
    history,
    progress: 100,
    elapsed: 842,
    error: "",
    notice: "",
    ui: {
      previewAccent: null,
      sidebarOpen: false,
      historyOpen: false,
      advancedOpen: false,
      tab: "results",
    },
  };
  const listeners = new Set<() => void>();
  const emit = (patch: Partial<Snapshot>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };
  const ui = (patch: Partial<Snapshot["ui"]>) =>
    emit({ ui: { ...state.ui, ...patch } });
  let controller: AbortController | null = null;
  const wait = (ms: number, signal: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        reject(new DOMException("Run cancelled", "AbortError"));
      };
      const timer = setTimeout(() => {
        signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) abort();
    });
  const persist = (key: string, value: string) => {
    try {
      localStorage.setItem(`${preferenceKey}-${key}`, value);
    } catch {
      /* In-memory preferences still work. */
    }
  };
  const api: WorkbenchAdapter = {
    accentPresets,
    modes,
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) controller?.abort();
      };
    },
    formatResult: (result) => JSON.stringify(result, null, 2),
    async run(signal) {
      if (signal?.aborted)
        throw new DOMException("Run cancelled", "AbortError");
      if (state.status === "running")
        throw new Error(
          "A task is already running. Cancel it before starting another.",
        );
      const config = { ...state.config },
        id = `run_${String(++runId).padStart(4, "0")}`;
      const own = new AbortController();
      controller = own;
      const onAbort = () => own.abort();
      signal?.addEventListener("abort", onAbort, { once: true });
      const started = performance.now();
      emit({
        status: "running",
        progress: 0,
        elapsed: 0,
        result: null,
        error: "",
        notice: "",
        logs: [log("INFO", `${id} · Task accepted`)],
      });
      try {
        await wait(220, own.signal);
        const result = process(config, id, 0);
        emit({
          progress: 25,
          elapsed: Math.round(performance.now() - started),
          logs: [
            ...state.logs,
            log("INFO", `Parsed ${result.total} event objects`),
          ],
        });
        await wait(260, own.signal);
        emit({
          progress: 60,
          elapsed: Math.round(performance.now() - started),
          logs: [
            ...state.logs,
            log(
              "INFO",
              modes.find((m) => m.value === config.mode)!.description,
            ),
          ],
        });
        await wait(320, own.signal);
        result.duration = Math.round(performance.now() - started);
        result.completedAt = Date.now();
        const issues = result.records
          .filter((r) => r.issues.length)
          .map((r) => log("WARN", `${r.id} · ${r.issues.join("; ")}`));
        emit({
          status: "succeeded",
          progress: 100,
          elapsed: result.duration,
          result,
          history: [{ id, config, result }, ...state.history].slice(0, 20),
          logs: [
            ...state.logs,
            ...issues,
            log(
              "INFO",
              `Completed · ${result.valid} valid records, ${result.warnings} warnings`,
            ),
          ],
          notice: "Task completed. Results are ready to copy or export.",
        });
        return result;
      } catch (error) {
        const cancelled =
          error instanceof DOMException && error.name === "AbortError";
        const message =
          error instanceof Error
            ? error.message
            : "Task failed. Check the input and retry.";
        emit({
          status: cancelled ? "cancelled" : "failed",
          error: cancelled ? "" : message,
          elapsed: Math.round(performance.now() - started),
          logs: [
            ...state.logs,
            log(
              cancelled ? "WARN" : "ERROR",
              cancelled
                ? "Run cancelled. Previous history remains available."
                : message,
            ),
          ],
          notice: cancelled
            ? "Run cancelled. Edit the input or restore a completed run."
            : "",
        });
        throw error;
      } finally {
        signal?.removeEventListener("abort", onAbort);
        if (controller === own) controller = null;
      }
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
        case "toggle":
          ui({ [action.key]: action.value });
          break;
        case "tab":
          ui({ tab: action.value });
          break;
        case "config":
          if (state.status !== "running")
            emit({ config: { ...state.config, ...action.value }, error: "" });
          break;
        case "run":
          try {
            await api.run(signal);
          } catch {
            /* run publishes a recoverable state. */
          }
          break;
        case "cancel":
          controller?.abort();
          break;
        case "restore": {
          const item = state.history.find((h) => h.id === action.id);
          if (item && state.status !== "running") {
            emit({
              config: { ...item.config },
              result: item.result,
              status: "succeeded",
              progress: 100,
              elapsed: item.result.duration,
              error: "",
              notice: `Restored ${item.id}.`,
              logs: [log("INFO", `Restored completed run ${item.id}`)],
            });
            ui({ historyOpen: false, tab: "results" });
          }
          break;
        }
        case "dismiss":
          emit({ notice: "", error: "" });
          break;
        case "copy":
        case "export": {
          if (!state.result) {
            emit({ notice: "Complete a task before copying or exporting." });
            break;
          }
          try {
            const json = api.formatResult(state.result);
            if (action.type === "copy")
              await navigator.clipboard.writeText(json);
            else {
              const url = URL.createObjectURL(
                new Blob([json], { type: "application/json" }),
              );
              const link = document.createElement("a");
              link.href = url;
              link.download = `${state.result.id}.json`;
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 0);
            }
            emit({
              notice:
                action.type === "copy"
                  ? "Result copied to clipboard."
                  : "Result exported as JSON.",
            });
          } catch {
            emit({
              notice:
                "Browser access was denied. Try exporting the result instead.",
            });
          }
          break;
        }
      }
    },
  };
  return api;
}
export const adapter = createMockAdapter();
