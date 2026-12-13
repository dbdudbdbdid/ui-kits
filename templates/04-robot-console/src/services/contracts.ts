export type Protocol = "Mock" | "ROSBridge" | "Custom WS";
export type Mode = "Manual" | "Nav" | "Idle";
export type MapTool = "Pan" | "2D Pose" | "Nav Goal" | "Waypoint";
export type AccentPreset = "cobalt" | "signal" | "emerald" | "mono";
export interface Pose2D {
  x: number;
  y: number;
  yaw: number;
}
export interface MapGrid {
  width: number;
  height: number;
  resolution: number;
  origin: Pose2D;
  data: Int8Array;
  name: string;
}
export interface LaserScan {
  points: Pose2D[];
}
export interface NavGoal extends Pose2D {
  id: number;
}
export interface TwistCommand {
  x: number;
  y: number;
  z: number;
}
export interface WaypointMission {
  points: NavGoal[];
  loop: boolean;
  index: number;
  state: "Ready" | "Running" | "Paused" | "Complete" | "Cancelled";
}
export interface ActionDefinition {
  id: string;
  name: string;
  parameter: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  duration: number;
}
export interface ActionExecution {
  id: string;
  progress: number;
  state: "Running" | "Complete" | "Cancelled";
  value: number;
}
export type VideoStream = "Front RGB" | "Depth" | "YOLO Overlay";
export interface Sample {
  time: number;
  linear: number;
  angular: number;
  current: number;
}
export interface TelemetrySnapshot extends Sample {
  battery: number;
  voltage: number;
  latency: number;
  confidence: number;
  motors: { name: string; temp: number; load: number }[];
}
export interface LogEntry {
  id: number;
  time: number;
  level: "INFO" | "WARN" | "ERROR";
  source: string;
  message: string;
}
export interface EstopState {
  latched: boolean;
  confirming: boolean;
  releasing: boolean;
}
export interface RobotData {
  map: MapGrid;
  pose: Pose2D;
  scan: LaserScan;
  path: Pose2D[];
  goal: Pose2D | null;
  mission: WaypointMission;
  action: ActionExecution | null;
  mode: Mode;
  telemetry: TelemetrySnapshot;
  video?: string;
  fps: number;
}
export interface Snapshot extends RobotData {
  protocol: Protocol;
  host: string;
  connection: "Online" | "Connecting" | "Offline";
  estop: EstopState;
  twist: TwistCommand;
  linearLimit: number;
  angularLimit: number;
  logs: LogEntry[];
  samples: Sample[];
  notice: string;
  theme: "dark" | "light";
  accent: AccentPreset;
  ui: {
    previewAccent: AccentPreset | null;
    tool: MapTool;
    stream: VideoStream;
    panel: "Control" | "Mission";
    swapped: boolean;
    collapsed: boolean;
    drawer: boolean;
    diagnostics: "System Logs" | "Telemetry";
    level: "ALL" | LogEntry["level"];
    keyword: string;
    follow: boolean;
    channel: "angular" | "current";
    settings: boolean;
    sidebar: boolean;
  };
}
type SimpleCommand =
  | "estop"
  | "request-release"
  | "release"
  | "dismiss-release"
  | "zero"
  | "cancel-action"
  | "clear"
  | "copy"
  | "theme"
  | "stop-nav";
export type Command =
  | { [K in SimpleCommand]: { type: K } }[SimpleCommand]
  | { type: "mission"; value: "Start" | "Pause" | "Cancel" }
  | { type: "loop"; value: boolean }
  | { type: "delete"; id: number }
  | { type: "mode"; value: Mode }
  | { type: "drive"; value: TwistCommand }
  | { type: "point"; tool: Exclude<MapTool, "Pan">; value: Pose2D }
  | { type: "limits"; linear?: number; angular?: number }
  | { type: "action"; id: string; value: number }
  | { type: "connect"; protocol: Protocol; host: string }
  | { type: "accent"; value: AccentPreset }
  | { type: "preview-accent"; value: AccentPreset | null }
  | { type: "ui"; value: Partial<Snapshot["ui"]> };
export interface RobotAdapter {
  getSnapshot(): Snapshot;
  subscribe(fn: () => void): () => void;
  dispatch(cmd: Command, signal?: AbortSignal): Promise<void>;
  accentPresets: readonly {
    value: AccentPreset;
    label: string;
    light: string;
    dark: string;
  }[];
  actions: readonly ActionDefinition[];
  endpoints: Record<Protocol, string>;
  filteredLogs(): LogEntry[];
}
export interface Transport {
  connect(
    url: string,
    receive: (
      data: Partial<RobotData> & { latched?: boolean; log?: string },
    ) => void,
    closed: (message: string) => void,
  ): void;
  send(cmd: Command): void;
  close(): void;
}
