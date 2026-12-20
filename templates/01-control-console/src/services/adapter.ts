import { createSoundEngine } from "./soundEngine";
import type {
  ConsoleAdapter,
  LogEntry,
  LogFilter,
  Parameters,
  Snapshot,
  ThemePack,
  SignalFrame,
} from "./contracts";

const defaults: Parameters = {
  profile: "balanced",
  frequency: 30,
  exposure: 12,
  gain: 1.2,
  autoExposure: true,
  stabilization: true,
};
const target = {
  name: "Optical station",
  address: "192.168.1.24:8080",
  channel: "CH-01",
  firmware: "2.8.4",
  session: "ACQ-0248",
  simulated: true,
};
const specs = [
  {
    key: "frequency",
    label: "Sample rate",
    unit: "Hz",
    min: 1,
    max: 120,
    step: 1,
  },
  { key: "exposure", label: "Exposure", unit: "ms", min: 1, max: 40, step: 1 },
  { key: "gain", label: "Sensor gain", unit: "×", min: 1, max: 8, step: 0.1 },
] as const;

// One replaceable boundary: device state, commands, simulation, preferences and clipboard.
export function createMockAdapter(sound = createSoundEngine()): ConsoleAdapter {
  let soundVersion = 0;
  let id = 0;
  let ticks = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();
  const preferenceKey = "field-console-theme-pack-v1";
  let storedTheme: ThemePack = "obsidian";
  try {
    const saved = globalThis.localStorage?.getItem(preferenceKey);
    if (saved === "editorial" || saved === "swiss") storedTheme = saved;
  } catch {
    /* Use the session default when storage is blocked. */
  }
  const initialTime = Date.now();
  const frame = (time: number, count: number): SignalFrame => ({
    time,
    x: 9 * Math.sin(time * 1.35) + 2 * Math.sin(time * 3.6),
    y: 6 * Math.sin(time * 1.35 + 0.85) + 1.5 * Math.cos(time * 2.4),
    temperature: 38.4 + Math.sin(time * 0.25) * 0.6,
    samples: count,
    rate: 29.98 + Math.sin(time * 0.7) * 0.06,
  });
  const frames = Array.from({ length: 120 }, (_, i) =>
    frame(i * 0.2, 14820 + i * 30),
  );

  const entry = (
    level: LogEntry["level"],
    source: string,
    message: string,
    timestamp = Date.now(),
  ): LogEntry => ({ id: ++id, timestamp, level, source, message });
  let state: Snapshot = {
    ui: {
      view: "monitor",
      tab: "waveform",
      draft: { ...defaults },
      logFilter: { level: "ALL", query: "" },
      terminalOpen: true,
      follow: true,
      sidebarOpen: false,
      sidebarMobile: false,
      controlsOpen: false,
      commandOpen: false,
      sound: false,
      confirmation: null,
      pending: "",
      notice: "",
      error: "",
    },
    target,
    connection: "connected",
    run: "running",
    parameters: { ...defaults },
    revision: 1,
    theme: storedTheme,
    failNext: false,
    telemetry: {
      frames,
      latency: 12,
      frequency: 29.98,
      temperature: 38.4,
      samples: 18420,
      uptime: 614,
      position: { x: 12.48, y: 8.32 },
      timestamp: initialTime,
      history: Array.from(
        { length: 32 },
        (_, i) => 29.7 + Math.sin(i * 0.65) * 0.22,
      ),
      path: Array.from({ length: 58 }, (_, i) => ({
        x: -75 + i * 2.5,
        y: Math.sin(i * 0.085) * 37 + Math.cos(i * 0.19) * 5,
      })),
    },
    logs: [
      entry(
        "INFO",
        "transport",
        "Session established with 192.168.1.24:8080",
        initialTime - 9000,
      ),
      entry(
        "INFO",
        "device",
        "Optical station ready · firmware 2.8.4",
        initialTime - 8000,
      ),
      entry(
        "INFO",
        "config",
        "Balanced profile loaded · 30 Hz / 12 ms / 1.2×",
        initialTime - 6500,
      ),
      entry(
        "WARN",
        "timing",
        "Clock offset 2.4 ms; synchronization applied",
        initialTime - 5000,
      ),
      entry(
        "INFO",
        "acquisition",
        "Previous acquisition stopped; session ready to start",
        initialTime - 3000,
      ),
    ],
  };
  function emit(patch: Partial<Snapshot>) {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  }
  function log(level: LogEntry["level"], source: string, message: string) {
    emit({ logs: [...state.logs, entry(level, source, message)].slice(-250) });
  }
  function requireConnection() {
    if (state.connection !== "connected")
      throw new Error(
        "Target is disconnected. Reconnect before sending a command.",
      );
  }
  function delay(ms: number, signal?: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
      if (signal?.aborted)
        return reject(new DOMException("Request cancelled", "AbortError"));
      const abort = () => {
        clearTimeout(timeout);
        reject(new DOMException("Request cancelled", "AbortError"));
      };
      const timeout = setTimeout(() => {
        signal?.removeEventListener("abort", abort);
        resolve();
      }, ms);
      signal?.addEventListener("abort", abort, { once: true });
    });
  }
  function tick() {
    if (state.connection !== "connected" || state.run !== "running") return;
    ticks++;
    const t = state.telemetry;
    const previous = t.frames.at(-1)?.time ?? 0;
    const incoming = Array.from({ length: 5 }, (_, i) =>
      frame(
        previous + (i + 1) * 0.2,
        t.samples + ((i + 1) * state.parameters.frequency) / 5,
      ),
    );
    const position = { x: incoming[4].x, y: incoming[4].y };
    const frequency =
      state.parameters.frequency - 0.02 + Math.sin(ticks * 0.7) * 0.06;
    emit({
      telemetry: {
        ...t,
        frames: [...t.frames, ...incoming].slice(-120),
        latency: 11 + (ticks % 4),
        frequency,
        temperature: 38.4 + Math.sin(ticks * 0.06) * 0.6,
        samples: t.samples + state.parameters.frequency,
        uptime: t.uptime + 1,
        position,
        timestamp: Date.now(),
        history: [...t.history.slice(-31), frequency],
      },
    });
    if (ticks % 6 === 0)
      log(
        "INFO",
        "acquisition",
        `${state.parameters.frequency * 6} samples received · buffer nominal`,
      );
    if (ticks % 23 === 0)
      log("WARN", "timing", "Frame interval deviation 1.2 ms; recovered");
  }
  const filterLogs = (logs: LogEntry[], filter: LogFilter) =>
    logs.filter(
      (item) =>
        (filter.level === "ALL" || item.level === filter.level) &&
        `${item.message} ${item.source} ${item.level}`
          .toLowerCase()
          .includes(filter.query.trim().toLowerCase()),
    );
  const api: ConsoleAdapter = {
    parameterSpecs: specs,
    async dispatch(action, signal) {
      const update = (patch: Partial<Snapshot["ui"]>) =>
        emit({ ui: { ...state.ui, ...patch } });
      switch (action.type) {
        case "view":
          update({ view: action.value, sidebarMobile: false });
          return;
        case "tab":
          update({ tab: action.value, view: "monitor" });
          return;
        case "sound": {
          const request = ++soundVersion;
          if (!action.value) {
            sound.dispose();
            update({ sound: false });
            return;
          }
          try {
            await sound.enable();
            if (request === soundVersion) {
              update({ sound: true });
              sound.play("key");
            }
          } catch {
            if (request === soundVersion) {
              sound.dispose();
              update({
                sound: false,
                notice: "Sound unavailable in this browser.",
              });
            }
          }
          return;
        }
        case "draft":
          if (
            state.ui.sound &&
            action.source === "slider" &&
            specs.some(
              ({ key }) =>
                action.value[key] !== undefined &&
                action.value[key] !== state.ui.draft[key],
            )
          )
            sound.play("tick");
          if (
            state.ui.sound &&
            state.theme === "swiss" &&
            action.value.profile &&
            action.value.profile !== state.ui.draft.profile
          )
            sound.play("key");
          update({ draft: { ...state.ui.draft, ...action.value }, error: "" });
          return;
        case "filter":
          update({ logFilter: { ...state.ui.logFilter, ...action.value } });
          return;
        case "toggle":
          update({ [action.key]: action.value ?? !state.ui[action.key] });
          return;
        case "confirm":
          update({ confirmation: action.value, error: "" });
          return;
        case "theme":
          api.setTheme(action.value);
          return;
        case "simulate":
          api.setFailureSimulation(action.value);
          return;
        case "discard":
          update({ draft: { ...state.parameters }, error: "" });
          return;
        case "dismiss":
          update({ notice: "", error: "" });
          return;
        case "command":
          break;
      }
      if (state.ui.pending) return;
      if (
        state.ui.sound &&
        (action.value === "toggle" || action.value === "apply")
      )
        sound.play("key");
      update({ pending: action.value, error: "", notice: "" });
      try {
        switch (action.value) {
          case "toggle":
            if (state.connection !== "connected") await api.connect(signal);
            else if (state.run === "running") await api.stop(signal);
            else await api.start(signal);
            break;
          case "connect":
            await api.connect(signal);
            break;
          case "disconnect":
            await api.disconnect(signal);
            break;
          case "apply":
            await api.apply({ ...state.ui.draft }, signal);
            update({ draft: { ...state.parameters } });
            break;
          case "reset":
            await api.reset(signal);
            update({ draft: { ...state.parameters }, confirmation: null });
            break;
          case "emergency":
            await api.emergencyStop(signal);
            update({ confirmation: null });
            break;
          case "clear":
            await api.clearLogs(signal);
            update({ confirmation: null });
            break;
          case "copy":
            await api.copyLogs(state.ui.logFilter, signal);
            break;
        }
        const messages = {
          toggle:
            state.run === "running"
              ? "Acquisition is running."
              : "Session ready. Acquisition is stopped.",
          connect: "Target connected.",
          disconnect: "Target disconnected.",
          apply:
            "Parameters applied. Device acknowledged the new configuration.",
          reset: "Session reset. Default parameters restored.",
          emergency:
            "Emergency stop latched. Reset the session before starting.",
          clear: "Event history cleared.",
          copy: "Filtered events copied to clipboard.",
        };
        update({ notice: messages[action.value] });
      } catch (error) {
        update({
          error:
            error instanceof Error
              ? error.message
              : "Command failed. Reconnect and retry.",
        });
      } finally {
        update({ pending: "" });
      }
    },
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      if (!timer) timer = setInterval(tick, 1000);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) {
          clearInterval(timer);
          timer = undefined;
          soundVersion++;
          sound.dispose();
          if (state.ui.sound) emit({ ui: { ...state.ui, sound: false } });
        }
      };
    },
    async connect(signal) {
      if (state.connection === "connecting")
        throw new Error("Connection is already in progress.");
      const run = state.run === "halted" ? "halted" : "idle";
      emit({ connection: "connecting", run });
      try {
        await delay(950, signal);
        emit({ connection: "connected", run });
        log("INFO", "transport", "Connection established. Ready to acquire.");
      } catch (error) {
        emit({
          connection: "disconnected",
          run: state.run === "halted" ? "halted" : "idle",
        });
        throw error;
      }
    },
    async disconnect(signal) {
      await delay(180, signal);
      emit({
        connection: "disconnected",
        run: state.run === "halted" ? "halted" : "idle",
      });
      log("WARN", "transport", "Target disconnected by operator");
    },
    async start(signal) {
      requireConnection();
      if (state.run === "halted")
        throw new Error(
          "Emergency stop is latched. Reset the session before starting.",
        );
      await delay(350, signal);
      requireConnection();
      emit({ run: "running" });
      log("INFO", "acquisition", "Acquisition started on CH-01");
    },
    async stop(signal) {
      requireConnection();
      if (state.run === "halted")
        throw new Error("Emergency stop is latched. Reset before acquiring.");
      await delay(250, signal);
      requireConnection();
      emit({ run: "idle" });
      log("INFO", "acquisition", "Acquisition stopped; last samples retained");
    },
    async apply(parameters, signal) {
      requireConnection();
      for (const spec of specs) {
        const value = parameters[spec.key];
        if (
          !Number.isFinite(value) ||
          value < spec.min ||
          value > spec.max ||
          Math.abs(
            (value - spec.min) / spec.step -
              Math.round((value - spec.min) / spec.step),
          ) > 1e-6
        )
          throw new Error(
            `${spec.label} must be ${spec.min}–${spec.max} ${spec.unit}, in steps of ${spec.step}.`,
          );
      }
      if (
        !["precision", "balanced", "fast"].includes(parameters.profile) ||
        typeof parameters.autoExposure !== "boolean" ||
        typeof parameters.stabilization !== "boolean"
      )
        throw new Error(
          "Invalid acquisition parameters. Restore a valid profile.",
        );
      await delay(650, signal);
      requireConnection();
      if (state.failNext) {
        emit({ failNext: false });
        log(
          "ERROR",
          "config",
          "Parameter acknowledgement timed out; previous configuration retained",
        );
        throw new Error(
          "Device did not acknowledge parameters. Previous values are retained; retry to apply.",
        );
      }
      emit({ parameters: { ...parameters }, revision: state.revision + 1 });
      log(
        "INFO",
        "config",
        `Parameters applied · revision ${state.revision} · ${parameters.frequency} Hz / ${parameters.exposure} ms / ${parameters.gain}×`,
      );
    },
    async reset(signal) {
      requireConnection();
      await delay(500, signal);
      requireConnection();
      emit({
        parameters: { ...defaults },
        run: "idle",
        revision: state.revision + 1,
        telemetry: { ...state.telemetry, samples: 0, uptime: 0, history: [] },
      });
      log(
        "WARN",
        "operator",
        "Session reset. Defaults restored; acquisition is idle.",
      );
    },
    async emergencyStop(signal) {
      requireConnection();
      await delay(100, signal);
      emit({ run: "halted" });
      log(
        "ERROR",
        "operator",
        "Emergency stop latched. Reset required before acquisition.",
      );
    },
    async clearLogs(signal) {
      await delay(80, signal);
      emit({ logs: [] });
    },
    async copyLogs(filter, signal) {
      await delay(0, signal);
      const logs = filterLogs(state.logs, filter);
      if (!logs.length) throw new Error("No matching events to copy.");
      if (!globalThis.navigator?.clipboard)
        throw new Error(
          "Clipboard unavailable. Use localhost or HTTPS and allow clipboard access.",
        );
      await navigator.clipboard.writeText(
        logs
          .map(
            (item) =>
              `${new Date(item.timestamp).toISOString()} [${item.level}] ${item.source}: ${item.message}`,
          )
          .join("\n"),
      );
      return logs.length;
    },
    filterLogs,
    setTheme(theme) {
      if (
        state.theme === theme ||
        !["obsidian", "editorial", "swiss"].includes(theme)
      )
        return;
      if (state.ui.sound) sound.play("theme");
      emit({ theme });
      try {
        globalThis.localStorage?.setItem(preferenceKey, theme);
      } catch {
        /* In-memory preference remains active. */
      }
    },
    setFailureSimulation(enabled) {
      emit({ failNext: enabled });
    },
  };
  return api;
}
export const adapter = createMockAdapter();
