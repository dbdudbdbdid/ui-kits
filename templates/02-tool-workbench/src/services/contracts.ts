export type ThemePack = "obsidian" | "editorial" | "swiss";
export type Mode = "validate" | "normalize" | "redact";
export type RunStatus =
  "idle" | "running" | "succeeded" | "failed" | "cancelled";
export type OutputTab = "results" | "json" | "logs";
export interface TaskConfig {
  name: string;
  mode: Mode;
  input: string;
  trim: boolean;
  requireEmail: boolean;
  limit: number;
}
export interface ResultRecord {
  id: string;
  event: string;
  amount: number;
  currency: string;
  email: string;
  status: "valid" | "warning";
  issues: string[];
}
export interface TaskResult {
  id: string;
  name: string;
  mode: Mode;
  completedAt: number;
  duration: number;
  records: ResultRecord[];
  valid: number;
  warnings: number;
  total: number;
}
export interface LogEntry {
  id: number;
  timestamp: number;
  level: "INFO" | "WARN" | "ERROR";
  message: string;
}
export interface HistoryEntry {
  id: string;
  config: TaskConfig;
  result: TaskResult;
}
export interface Snapshot {
  theme: ThemePack;
  config: TaskConfig;
  status: RunStatus;
  progress: number;
  elapsed: number;
  result: TaskResult | null;
  logs: LogEntry[];
  history: HistoryEntry[];
  error: string;
  errorField: "name" | "input" | "limit" | null;
  notice: string;
  ui: {
    sidebarOpen: boolean;
    historyOpen: boolean;
    advancedOpen: boolean;
    tab: OutputTab;
  };
}
export type Action =
  | { type: "theme"; value: ThemePack }
  | {
      type: "toggle";
      key: "sidebarOpen" | "historyOpen" | "advancedOpen";
      value: boolean;
    }
  | { type: "config"; value: Partial<TaskConfig> }
  | { type: "tab"; value: OutputTab }
  | { type: "run" }
  | { type: "cancel" }
  | { type: "restore"; id: string }
  | { type: "copy" }
  | { type: "export" }
  | { type: "dismiss" };
export interface WorkbenchAdapter {
  recordLimit: { min: number; max: number; step: number };
  modes: readonly { value: Mode; label: string; description: string }[];
  getSnapshot(): Snapshot;
  subscribe(listener: () => void): () => void;
  dispatch(action: Action, signal?: AbortSignal): Promise<void>;
  run(signal?: AbortSignal): Promise<TaskResult>;
  formatResult(result: TaskResult): string;
}
