export type Connection = "connected" | "connecting" | "disconnected";
export type RunState = "running" | "idle" | "halted";
export type Level = "INFO" | "WARN" | "ERROR";
export type Mode = "grid" | "feed" | "overview";
export type View = "monitor" | "settings";
export type AccentPreset = "cobalt" | "signal" | "emerald" | "mono";
export interface AccentOption {
  value: AccentPreset;
  label: string;
  light: string;
  dark: string;
}
export type Theme = "light" | "dark";
export type Profile = "precision" | "balanced" | "fast";
export type Danger = "reset" | "emergency" | "clear";
export interface Parameters {
  profile: Profile;
  frequency: number;
  exposure: number;
  gain: number;
  autoExposure: boolean;
  stabilization: boolean;
}
export interface Point {
  x: number;
  y: number;
}
export interface SignalFrame {
  time: number;
  x: number;
  y: number;
  temperature: number;
  samples: number;
  rate: number;
}
export type MonitorTab = "waveform" | "trajectory" | "telemetry";
export interface ConsoleUI {
  previewAccent: AccentPreset | null;
  view: View;
  tab: MonitorTab;
  draft: Parameters;
  logFilter: LogFilter;
  terminalOpen: boolean;
  follow: boolean;
  sidebarOpen: boolean;
  sidebarMobile: boolean;
  controlsOpen: boolean;
  commandOpen: boolean;
  confirmation: Danger | null;
  pending: string;
  notice: string;
  error: string;
}
export type ConsoleAction =
  | { type: "view"; value: View }
  | { type: "tab"; value: MonitorTab }
  | { type: "draft"; value: Partial<Parameters> }
  | { type: "filter"; value: Partial<LogFilter> }
  | {
      type: "toggle";
      key:
        | "terminalOpen"
        | "follow"
        | "sidebarOpen"
        | "sidebarMobile"
        | "controlsOpen"
        | "commandOpen";
      value?: boolean;
    }
  | { type: "confirm"; value: Danger | null }
  | { type: "theme" }
  | { type: "accent"; value: AccentPreset }
  | { type: "preview-accent"; value: AccentPreset | null }
  | { type: "simulate"; value: boolean }
  | { type: "discard" }
  | { type: "dismiss" }
  | {
      type: "command";
      value:
        | "toggle"
        | "connect"
        | "disconnect"
        | "apply"
        | "reset"
        | "emergency"
        | "clear"
        | "copy";
    };
export interface Telemetry {
  frames: SignalFrame[];
  latency: number;
  frequency: number;
  temperature: number;
  samples: number;
  uptime: number;
  position: Point;
  history: number[];
  path: Point[];
  timestamp: number;
}
export interface LogEntry {
  id: number;
  timestamp: number;
  level: Level;
  source: string;
  message: string;
}
export interface LogFilter {
  level: Level | "ALL";
  query: string;
}
export interface Target {
  name: string;
  address: string;
  channel: string;
  firmware: string;
  session: string;
  simulated: boolean;
}
export interface Snapshot {
  accent: AccentPreset;
  ui: ConsoleUI;
  target: Target;
  connection: Connection;
  run: RunState;
  parameters: Parameters;
  telemetry: Telemetry;
  logs: LogEntry[];
  revision: number;
  theme: Theme;
  failNext: boolean;
}
export interface ParameterSpec {
  key: "frequency" | "exposure" | "gain";
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}
export interface ConsoleAdapter {
  accentPresets: readonly AccentOption[];
  dispatch(action: ConsoleAction, signal?: AbortSignal): Promise<void>;
  getSnapshot(): Snapshot;
  subscribe(listener: () => void): () => void;
  connect(signal?: AbortSignal): Promise<void>;
  disconnect(signal?: AbortSignal): Promise<void>;
  start(signal?: AbortSignal): Promise<void>;
  stop(signal?: AbortSignal): Promise<void>;
  apply(parameters: Parameters, signal?: AbortSignal): Promise<void>;
  reset(signal?: AbortSignal): Promise<void>;
  emergencyStop(signal?: AbortSignal): Promise<void>;
  clearLogs(signal?: AbortSignal): Promise<void>;
  copyLogs(filter: LogFilter, signal?: AbortSignal): Promise<number>;
  filterLogs(logs: LogEntry[], filter: LogFilter): LogEntry[];
  setTheme(theme: Theme): void;
  setFailureSimulation(enabled: boolean): void;
  parameterSpecs: readonly ParameterSpec[];
}
