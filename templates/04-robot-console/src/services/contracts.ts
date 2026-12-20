export type ThemePack = "obsidian" | "atelier" | "instrument";
export type ViewAngle = "Iso" | "Front" | "Side" | "Top";
export type JointFocus = { id: string; index: number };
export type PaletteAction = {
  label: string;
  group: string;
  command: Command;
  disabled?: boolean;
};
export interface JointSpec {
  name: string;
  min: number;
  max: number;
  home: number;
}
export interface RobotCapabilities {
  base?: { enabled: boolean; holonomic?: boolean };
  arms: Array<{
    id: string;
    label: string;
    dof: number;
    /** XYZ from chassis origin in mm, Z up. Yaw in degrees. */
    mountOffset?: [number, number, number];
    mountYaw?: number;
    /** Six main links, from the rotary pedestal to the wrist flange (mm). */
    linkLengths?: [number, number, number, number, number, number];
    joints: JointSpec[];
    endEffector: "gripper" | "force-tool" | "io";
  }>;
}
export type ArmSpec = RobotCapabilities["arms"][number];
export type Workspace = "Base" | "Arms" | "Mission";
export type ArmView =
  "Head RGB" | "Left Wrist" | "Right Wrist" | "Tag / Overlay" | "Joint view";
export type ToolPose = [number, number, number, number, number, number];
export interface Teaching {
  id: number;
  joints: number[];
  tcp: ToolPose;
}
export interface Jog {
  space: "Joint" | "Cartesian";
  frame: "Base" | "Tool";
  axis: number;
  sign: 1 | -1;
  step: number;
}
export interface ArmState {
  id: string;
  enabled: boolean;
  fault: string | null;
  speed: number;
  joints: number[];
  tcp: ToolPose;
  torques: number[];
  force: number;
  target: number;
  active: boolean;
  opening: number;
  jog: Jog | null;
  move: { kind: "Stow" | "Home" | "MoveJ" | "MoveL"; to: Teaching } | null;
  poses: Teaching[];
}
export interface Sequence {
  initialJoints?: Record<string, number[]>;
  steps: string[];
  index: number;
  elapsed: number;
  state: WaypointMission["state"];
}
export type ArmCommand =
  | {
      type: "arm";
      id: string;
      op:
        | "enable"
        | "disable"
        | "clear-fault"
        | "stow"
        | "home"
        | "record"
        | "stop";
    }
  | {
      type: "arm";
      id: string;
      op: "speed" | "opening" | "target" | "delete" | "MoveJ" | "MoveL";
      value: number;
    }
  | { type: "arm"; id: string; op: "active"; value: boolean }
  | { type: "arm"; id: string; op: "jog"; value: Jog };
export type ArmSample = Record<string, { torques: number[]; force: number }>;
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
  subsystem: "BASE" | "ARMS" | "SAFETY";
  message: string;
}
export interface EstopState {
  latched: boolean;
  confirming: boolean;
  releasing: boolean;
}
export interface RobotData {
  capabilities: RobotCapabilities;
  arms: ArmState[];
  sequence: Sequence;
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
  secondaryVideo?: string;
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
  samples: (Sample & { arms: ArmSample })[];
  hardware: string;
  awaiting: "arms" | "base" | "sequence" | null;
  workspace: Workspace;
  selected: string;
  notice: string;
  pack: ThemePack;
  theme: "dark" | "light";
  accent: AccentPreset;
  ui: {
    previewPack: ThemePack | null;
    inspect: JointFocus | null;
    pinned: JointFocus | null;
    showcase: boolean;
    commands: boolean;
    sound: boolean;
    orbit: boolean;
    feed: boolean;
    envelope: boolean;
    view: { angle: ViewAngle; revision: number };
    previewAccent: AccentPreset | null;
    tool: MapTool;
    stream: VideoStream;
    armView: ArmView;
    mini: boolean;
    mapView: boolean;
    source: "ALL" | LogEntry["subsystem"];
    joint: number;
    swapped: boolean;
    collapsed: boolean;
    drawer: boolean;
    diagnostics: "System Logs" | "Telemetry";
    level: "ALL" | LogEntry["level"];
    keyword: string;
    follow: boolean;
    channel: "angular" | "current" | "arm";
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
  | "showcase"
  | "orbit"
  | "sound"
  | "stop-nav";
export type Command =
  | ArmCommand
  | { type: "pack"; value: ThemePack }
  | { type: "preview-pack"; value: ThemePack | null }
  | { type: "inspect"; value: JointFocus | null; pin?: boolean }
  | { type: "view"; value: ViewAngle }
  | { type: "commands"; value: boolean }
  | { type: "workspace"; value: Workspace }
  | { type: "preset" | "select-arm"; value: string }
  | { type: "sequence"; value: "Start" | "Pause" | "Cancel" }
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
  hardware: readonly string[];
  actions: readonly ActionDefinition[];
  endpoints: Record<Protocol, string>;
  filteredLogs(): LogEntry[];
}
export interface Transport {
  connect(
    url: string,
    receive: (
      data: Partial<RobotData> & {
        latched?: boolean;
        log?: string;
        subsystem?: LogEntry["subsystem"];
        jointFrame?: Record<string, { angle: number; torque?: number }>;
      },
    ) => void,
    closed: (message: string) => void,
  ): void;
  send(cmd: Command): void;
  close(): void;
}
