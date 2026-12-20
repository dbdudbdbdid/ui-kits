import { feedback } from "./feedback";
import { packs, packKeys } from "./console";
import { limitState } from "./kinematics";
import type {
  RobotAdapter,
  RobotCapabilities,
  Command,
  MapGrid,
  Pose2D,
  Snapshot,
  TwistCommand,
  ActionDefinition,
  Transport,
  Protocol,
  LogEntry,
  RobotData,
} from "./contracts";
import {
  profiles,
  validConfig,
  workspaces,
  newSequence,
  newArm,
  applyArm,
  tickArm,
  lockArm,
  stopped,
  baseLocked,
  baseActive,
  armLocked,
  inSequence,
} from "./manipulation";
import { intersectsModel } from "./kinematics";
export const zero: TwistCommand = { x: 0, y: 0, z: 0 };
const home = { x: 4.5, y: 3.5, yaw: 0 };
const start = { x: 11.5, y: 7.5, yaw: 0.48 };
const presets = [
  { value: "cobalt", label: "Cobalt", light: "#2563eb", dark: "#3b82f6" },
  { value: "signal", label: "Signal", light: "#ea580c", dark: "#f97316" },
  { value: "emerald", label: "Emerald", light: "#059669", dark: "#10b981" },
  { value: "mono", label: "Monochrome", light: "#18181b", dark: "#e4e4e7" },
] as const;
const actions: ActionDefinition[] = [
  {
    id: "home",
    name: "Stand / Home",
    parameter: "Height",
    value: 42,
    min: 20,
    max: 60,
    unit: "cm",
    duration: 2,
  },
  {
    id: "dock",
    name: "Dock & Charge",
    parameter: "Target",
    value: 95,
    min: 80,
    max: 100,
    unit: "%",
    duration: 6,
  },
  {
    id: "scan",
    name: "Inspect Scan",
    parameter: "Sweep",
    value: 180,
    min: 30,
    max: 360,
    unit: "°",
    duration: 4,
  },
  {
    id: "imu",
    name: "Calibrate IMU",
    parameter: "Samples",
    value: 100,
    min: 20,
    max: 500,
    unit: "",
    duration: 4,
  },
  {
    id: "clear",
    name: "Clear Costmap",
    parameter: "Radius",
    value: 5,
    min: 1,
    max: 20,
    unit: "m",
    duration: 2,
  },
];
function warehouse(): MapGrid {
  const width = 240,
    height = 128,
    data = new Int8Array(width * height);
  function rect(x: number, y: number, w: number, h: number, v = 100) {
    for (let j = y; j < y + h; j++)
      data.fill(v, j * width + x, j * width + x + w);
  }
  rect(0, 0, width, height, -1);
  rect(8, 7, 224, 114);
  rect(10, 9, 220, 110, 0);
  for (const x of [24, 44, 64, 134, 154, 174]) {
    for (const y of [22, 82]) {
      rect(x, y, 9, 23);
      rect(x + 1, y + 11, 7, 1, 0);
    }
  }
  for (const x of [94, 110]) for (const y of [20, 91]) rect(x, y, 7, 17);
  for (const x of [50, 92, 133, 175])
    for (const y of [52, 75]) rect(x, y, 3, 3);
  rect(10, 65, 23, 2);
  rect(42, 65, 30, 2);
  rect(70, 67, 2, 9);
  rect(126, 54, 2, 18);
  rect(128, 54, 31, 2);
  rect(194, 9, 2, 36);
  rect(194, 45, 13, 2);
  rect(216, 45, 14, 2);
  rect(194, 82, 2, 37);
  rect(194, 80, 12, 2);
  rect(216, 80, 14, 2);
  for (let i = 0; i < 3; i++) {
    rect(203 + i * 7, 18, 5, 6);
    rect(205 + i * 7, 97, 5, 8);
  }
  return {
    width,
    height,
    resolution: 0.125,
    origin: { x: 0, y: 0, yaw: 0 },
    name: "Warehouse 01",
    data,
  };
}
function free(map: MapGrid, x: number, y: number, pad = 2) {
  const u = Math.floor(x / map.resolution),
    v = Math.floor(y / map.resolution);
  if (
    !Number.isFinite(u + v) ||
    u < pad ||
    v < pad ||
    u >= map.width - pad ||
    v >= map.height - pad
  )
    return false;
  for (let j = v - pad; j <= v + pad; j++)
    for (let i = u - pad; i <= u + pad; i++)
      if (map.data[j * map.width + i] !== 0) return false;
  return true;
}
const distance = (a: Pose2D, b: Pose2D) => Math.hypot(a.x - b.x, a.y - b.y);
function lineClear(m: MapGrid, a: Pose2D, b: Pose2D) {
  const n = Math.max(1, Math.ceil(distance(a, b) / 0.05));
  for (let i = 0; i <= n; i++)
    if (!free(m, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n))
      return false;
  return true;
}
// Four-neighbour flood fill with inflated obstacles, then line-of-sight simplification.
export function plan(m: MapGrid, a: Pose2D, b: Pose2D): Pose2D[] {
  if (!free(m, b.x, b.y)) return [];
  if (lineClear(m, a, b)) return [b];
  const w = m.width,
    r = m.resolution,
    key = (p: Pose2D) => Math.floor(p.y / r) * w + Math.floor(p.x / r);
  const point = (i: number) => ({
    x: ((i % w) + 0.5) * r,
    y: (Math.floor(i / w) + 0.5) * r,
    yaw: 0,
  });
  const queue = [key(a)],
    prev = new Map([[key(a), -1]]),
    end = key(b);
  for (let j = 0; j < queue.length && !prev.has(end); j++) {
    const k = queue[j];
    for (const n of [k - 1, k + 1, k - w, k + w]) {
      if (prev.has(n)) continue;
      const p = point(n);
      if (free(m, p.x, p.y)) {
        prev.set(n, k);
        queue.push(n);
      }
    }
  }
  if (!prev.has(end)) return [];
  const raw = [b];
  for (let k = prev.get(end)!; k !== -1; k = prev.get(k)!)
    raw.unshift(point(k));
  const path: Pose2D[] = [];
  let last = a;
  for (let i = 0; i < raw.length;) {
    let j = raw.length - 1;
    while (j > i && !lineClear(m, last, raw[j])) j--;
    if (!lineClear(m, last, raw[j])) return [];
    last = raw[j];
    path.push(last);
    i = j + 1;
  }
  return path;
}
function scan(m: MapGrid, p: Pose2D) {
  const points: Pose2D[] = [];
  for (let i = 0; i < 540; i++) {
    const yaw = (i * Math.PI) / 270;
    for (let d = 0.3; d < 10; d += 0.09) {
      const x = p.x + Math.cos(yaw) * d,
        y = p.y + Math.sin(yaw) * d;
      if (!free(m, x, y, 0)) {
        points.push({ x, y, yaw });
        break;
      }
    }
  }
  return { points };
}
function preference(key: string) {
  try {
    return globalThis.localStorage?.getItem("robot-console-" + key + "-v1");
  } catch {
    return null;
  }
}
function persist(key: string, v: string) {
  try {
    globalThis.localStorage?.setItem("robot-console-" + key + "-v1", v);
  } catch {
    /* Session only */
  }
}
export function createMockAdapter(
  factory?: (p: Protocol) => Transport,
  options?: {
    protocol?: Protocol;
    ros?: string;
    ws?: string;
    capabilities?: RobotCapabilities;
  },
) {
  const endpoints = {
    Mock: "Atlas 07",
    ROSBridge: options?.ros || "ws://localhost:9090",
    "Custom WS": options?.ws || "ws://localhost:8000/robot",
  };
  const map = warehouse(),
    time = Date.now(),
    listeners = new Set<() => void>();
  let counter = 0,
    waypoint = 3,
    driver: Transport | undefined,
    interval: ReturnType<typeof setInterval> | undefined;
  let epoch = 0,
    lastSample = 0,
    clock = time,
    lastDrive = 0,
    actionTime = 0,
    charge = 0;
  const entry = (
    source: string,
    message: string,
    level: LogEntry["level"] = "INFO",
    at = Date.now(),
    subsystem: LogEntry["subsystem"] = source === "safety"
      ? "SAFETY"
      : source === "arms"
        ? "ARMS"
        : "BASE",
  ) => ({ source, subsystem, message, level, time: at, id: ++counter });
  const hardware = options?.capabilities
    ? ["Custom", ...Object.keys(profiles)]
    : Object.keys(profiles);
  const capabilities = options?.capabilities ?? profiles[hardware[0]];
  if (!validConfig(capabilities)) throw Error("Invalid hardware configuration");
  function layout(c: RobotCapabilities) {
    return {
      capabilities: c,
      arms: c.arms.map(newArm),
      sequence: newSequence(c),
      workspace: workspaces(c)[0],
      selected: c.arms[0]?.id ?? "",
    };
  }
  const saved = preference("accent");
  const pack = packKeys.find((k) => k === preference("pack")) ?? "obsidian";
  const sound = feedback();
  const initial: RobotData = {
    ...layout(capabilities),
    map,
    pose: start,
    scan: scan(map, start),
    path: [],
    goal: null,
    mode: "Manual",
    action: null,
    fps: 20,
    mission: {
      points: [
        { x: 14.3, y: 9.3, yaw: 0, id: 1 },
        { x: 20.7, y: 8.4, yaw: -0.9, id: 2 },
        { x: 23.5, y: 4.1, yaw: -1.57, id: 3 },
      ],
      loop: false,
      state: "Ready",
      index: 0,
    },
    telemetry: {
      battery: 84,
      voltage: 25.1,
      latency: 12,
      confidence: 98.6,
      time,
      linear: 0,
      angular: 0,
      current: 1.6,
      motors: ["Front left", "Front right", "Rear left", "Rear right"].map(
        (name, i) => ({ name, temp: 36 + i, load: 10 + i }),
      ),
    },
  };
  let s: Snapshot = {
    ...initial,
    ...layout(capabilities),
    awaiting: null,
    hardware: options?.capabilities ? "Custom" : hardware[0],
    protocol: "Mock",
    host: endpoints.Mock,
    connection: "Online",
    twist: zero,
    linearLimit: 0.8,
    angularLimit: 1.2,
    notice: "",
    estop: { latched: false, confirming: false, releasing: false },
    pack,
    theme: packs[pack].mode,
    accent: presets.find((p) => p.value === saved)?.value ?? "cobalt",
    ui: {
      previewPack: null,
      inspect: null,
      pinned: null,
      showcase: false,
      sound: false,
      commands: false,
      orbit: false,
      envelope: false,
      feed: false,
      view: { angle: "Iso", revision: 0 },
      previewAccent: null,
      tool: "Pan",
      stream: "Front RGB",
      armView: "Head RGB",
      mapView: true,
      mini: true,
      source: "ALL",
      joint: 0,
      swapped: false,
      collapsed: false,
      drawer: true,
      diagnostics: "System Logs",
      level: "ALL",
      keyword: "",
      follow: true,
      channel: capabilities.base?.enabled ? "angular" : "arm",
      settings: false,
      sidebar: false,
    },
    samples: [],
    logs: [
      entry(
        "bridge",
        "Connected to Atlas 07 · local simulator",
        "INFO",
        time - 9000,
      ),
      entry(
        "mapping",
        "Warehouse 01 loaded · 0.125 m/cell",
        "INFO",
        time - 7300,
      ),
      entry(
        "lidar",
        "Isolated returns filtered near loading bay",
        "WARN",
        time - 4800,
      ),
      entry(
        "localization",
        "Pose initialized · confidence 98.6%",
        "INFO",
        time - 2500,
      ),
      entry(
        "mission",
        "Inspection route ready · 3 waypoints",
        "INFO",
        time - 1200,
      ),
    ],
  };
  function emit(p: Partial<Snapshot>) {
    if (
      s.ui.sound &&
      p.arms &&
      !p.capabilities &&
      p.arms.some(
        (a, i) =>
          a.joints !== s.arms[i]?.joints &&
          a.joints.some((v, k) => {
            const spec = s.capabilities.arms[i]?.joints[k];
            if (!spec || !s.arms[i]) return false;
            const level = limitState(v, spec);
            return (
              level !== "normal" &&
              level !== limitState(s.arms[i].joints[k], spec)
            );
          }),
      )
    )
      sound.play("limit");
    s = { ...s, ...p };
    listeners.forEach((fn) => fn());
  }
  function log(
    source: string,
    message: string,
    level: LogEntry["level"] = "INFO",
    subsystem?: LogEntry["subsystem"],
  ) {
    emit({
      logs: [
        ...s.logs.slice(-299),
        entry(source, message, level, Date.now(), subsystem),
      ],
      notice: message,
    });
  }
  function ui(p: Partial<Snapshot["ui"]>) {
    emit({ ui: { ...s.ui, ...p } });
  }
  function send(cmd: Command) {
    // Reserve the opposite subsystem until the gateway returns fresh state.
    if (driver) {
      if (
        cmd.type === "arm" &&
        ["active", "jog", "home", "stow", "MoveJ", "MoveL", "opening"].includes(
          cmd.op,
        )
      )
        emit({ awaiting: "arms" });
      if (cmd.type === "sequence" && cmd.value === "Start")
        emit({ awaiting: "sequence" });
      if (
        cmd.type === "action" ||
        (cmd.type === "point" && cmd.tool === "Nav Goal") ||
        (cmd.type === "mission" && cmd.value === "Start")
      )
        emit({ awaiting: "base" });
    }
    try {
      driver?.send(cmd);
    } catch {
      disconnect("Command failed. Check the gateway and reconnect.");
    }
  }
  function stop() {
    emit({
      twist: zero,
      telemetry: driver
        ? s.telemetry
        : { ...s.telemetry, linear: 0, angular: 0 },
    });
    send({ type: "zero" });
  }
  function halt(latched: boolean) {
    pendingHold = undefined;
    emit({
      awaiting: null,
      twist: zero,
      mode: "Idle",
      arms: s.arms.map(lockArm),
      sequence: inSequence(s)
        ? { ...s.sequence, state: "Cancelled" }
        : s.sequence,
      estop: { latched, confirming: false, releasing: false },
      goal: null,
      path: [],
      telemetry: { ...s.telemetry, linear: 0, angular: 0 },
      mission: { ...s.mission, state: "Cancelled", index: 0 },
      action:
        s.action?.state === "Running"
          ? { ...s.action, state: "Cancelled" }
          : s.action,
    });
    charge = 0;
  }
  function disconnect(message: string) {
    epoch++;
    driver?.close();
    driver = undefined;
    halt(s.estop.latched);
    emit({
      connection: "Offline",
      fps: 0,
      video: undefined,
      secondaryVideo: undefined,
    });
    log("bridge", message, "ERROR");
  }
  function connect(protocol: Protocol, host: string) {
    if (driver) {
      send({ type: "estop" });
      send({ type: "zero" });
    }
    const session = ++epoch;
    driver?.close();
    driver = undefined;
    halt(s.estop.latched);
    ui({
      settings: false,
      inspect: null,
      pinned: null,
      feed: false,
      orbit: false,
      tool: "Pan",
      armView: "Head RGB",
      mapView: true,
      joint: 0,
      source: "ALL",
      swapped: false,
      channel: "angular",
    });
    emit({
      protocol,
      host,
      connection: protocol === "Mock" ? "Online" : "Connecting",
      samples: [],
      fps: 0,
      video: undefined,
      secondaryVideo: undefined,
      logs: [],
    });
    if (protocol === "Mock") {
      emit({
        ...initial,
        ...layout(capabilities),
        hardware: options?.capabilities ? "Custom" : hardware[0],
        mode: "Idle",
        host: endpoints.Mock,
      });
      ui({ channel: capabilities.base?.enabled ? "angular" : "arm" });
      log("bridge", "Local simulator ready");
      return;
    }
    emit({
      ...layout(profiles["Mobile Base Only"]),
      hardware: "Gateway",
      map: {
        ...map,
        name: "Waiting for map",
        width: 0,
        height: 0,
        data: new Int8Array(),
      },
      scan: { points: [] },
      mission: { ...s.mission, points: [] },
      telemetry: {
        ...initial.telemetry,
        battery: 0,
        voltage: 0,
        latency: 0,
        confidence: 0,
        motors: [],
        current: 0,
      },
    });
    try {
      if (!factory) throw Error();
      driver = factory(protocol);
      driver.connect(
        host,
        (data) => {
          if (session !== epoch) return;
          const {
            latched,
            log: message,
            subsystem,
            jointFrame,
            ...patch
          } = data;
          const releasing = latched === false && s.estop.releasing;
          if (
            patch.capabilities &&
            JSON.stringify(patch.capabilities) !==
              JSON.stringify(s.capabilities)
          ) {
            if (!validConfig(patch.capabilities))
              return disconnect("Invalid hardware capabilities");
            halt(s.estop.latched);
            emit({ ...layout(patch.capabilities), samples: [] });
            ui({
              channel: s.capabilities.base?.enabled ? "angular" : "arm",
              joint: 0,
              inspect: null,
              pinned: null,
              feed: false,
              orbit: false,
              armView: "Head RGB",
              mapView: true,
            });
          }
          // Preserve geometry identity between identical gateway snapshots.
          delete patch.capabilities;
          if (
            patch.arms &&
            (patch.arms.length !== s.capabilities.arms.length ||
              patch.arms.some(
                (a, i) =>
                  a.id !== s.capabilities.arms[i].id ||
                  a.joints.length !== s.capabilities.arms[i].dof,
              ))
          )
            return disconnect("Arm feedback does not match hardware");
          const acknowledged =
            (s.awaiting === "arms" && patch.arms) ||
            (s.awaiting === "base" &&
              ("goal" in patch || "action" in patch || patch.mission)) ||
            (s.awaiting === "sequence" && patch.sequence);
          if (jointFrame && !s.estop.latched) {
            patch.arms = s.arms.map((a, i) => {
              const measurements = s.capabilities.arms[i].joints.map(
                (j) => jointFrame[j.name],
              );
              return {
                ...a,
                joints: a.joints.map((v, k) => measurements[k]?.angle ?? v),
                torques: a.torques.map((v, k) => measurements[k]?.torque ?? v),
              };
            });
          }
          if (latched === true && !s.estop.latched) halt(true);
          if (latched === false && s.estop.releasing) {
            halt(false);
            delete patch.mode;
            delete patch.goal;
            delete patch.path;
            delete patch.mission;
            delete patch.action;
          }
          if (s.estop.latched || releasing) {
            delete patch.arms;
            delete patch.sequence;
            if (patch.telemetry)
              patch.telemetry = { ...patch.telemetry, linear: 0, angular: 0 };
            delete patch.goal;
            delete patch.path;
            delete patch.mode;
            delete patch.action;
            delete patch.mission;
          }
          emit({
            ...patch,
            awaiting: acknowledged ? null : s.awaiting,
            connection: "Online",
          });
          if (message) log("bridge", message, "INFO", subsystem);
        },
        (message) => {
          if (session === epoch) disconnect(message);
        },
      );
    } catch {
      disconnect(
        "Invalid or unavailable WebSocket endpoint. Edit the address and reconnect.",
      );
    }
  }
  function navigate(goal: Pose2D, mission: boolean) {
    const path = plan(s.map, s.pose, goal);
    if (!path.length) {
      emit({
        goal: null,
        path: [],
        mission: { ...s.mission, state: "Cancelled" },
      });
      log("planner", "No clear route. Choose a free cell.", "WARN");
      return;
    }
    stop();
    emit({
      goal,
      path,
      mode: "Nav",
      mission: { ...s.mission, state: mission ? "Running" : "Ready" },
    });
    log(
      "planner",
      mission
        ? "Heading to waypoint " + (s.mission.index + 1)
        : "Navigation goal accepted",
    );
  }
  function arrive() {
    sound.play("arrive");
    const m = s.mission;
    emit({ pose: { ...s.goal! }, goal: null, path: [], twist: zero });
    if (m.state === "Running") {
      const index = m.index + 1;
      if (index < m.points.length || m.loop) {
        emit({ mission: { ...m, index: index % m.points.length } });
        navigate(m.points[s.mission.index], true);
        return;
      }
      emit({ mission: { ...m, state: "Complete" } });
    }
    if (inSequence(s)) nextStep();
    log("planner", "Destination reached");
  }

  function nextStep() {
    const seq = s.sequence,
      index = seq.index + 1;
    if (index >= seq.steps.length) {
      emit({
        sequence: { ...seq, state: "Complete" },
        arms: s.arms.map(lockArm),
        mode: "Idle",
      });
      log("arms", "Wall station · cycle complete");
      return;
    }
    emit({
      sequence: { ...seq, index, elapsed: 0 },
      mode: "Idle",
      arms: s.arms.map((a) => ({ ...stopped(a), enabled: index >= 2 })),
    });
    log(index === 1 ? "safety" : "arms", seq.steps[index]);
  }
  function cycle(value: "Start" | "Pause" | "Cancel") {
    const seq = s.sequence;
    if (!seq.steps.length) return;
    if (
      value === "Start" &&
      seq.state !== "Paused" &&
      (pendingHold ||
        baseActive(s) ||
        baseLocked(s) ||
        s.arms.some((a) => a.fault))
    )
      return;
    if (value !== "Start" && !inSequence(s)) return;
    if (driver) {
      send({ type: "sequence", value });
      return;
    }
    if (value === "Cancel") {
      halt(false);
      log("safety", "Wall station · cancelled", "WARN");
      return;
    }
    if (value === "Pause") {
      stop();
      emit({
        sequence: { ...seq, state: "Paused" },
        arms: s.arms.map(stopped),
      });
      log("safety", "Wall station · paused");
      return;
    }
    if (seq.state === "Paused") {
      emit({ sequence: { ...seq, state: "Running" } });
      log("arms", "Wall station · resumed");
      return;
    }
    emit({
      sequence: {
        ...newSequence(s.capabilities),
        state: "Running",
        initialJoints: Object.fromEntries(s.arms.map((a) => [a.id, a.joints])),
      },
      arms: s.arms.map(lockArm),
    });
    navigate({ x: 14.3, y: 9.3, yaw: 0 }, false);
    if (!s.goal) {
      halt(false);
      return;
    }
    log("mission", seq.steps[0]);
  }
  function stopJog() {
    for (const a of s.arms)
      if (a.jog || pendingHold === a.id) {
        void dispatch({ type: "arm", id: a.id, op: "stop" });
      }
  }
  function applySimulatedMotion(arms: Snapshot["arms"]) {
    if (
      arms.some((a, i) => a.joints !== s.arms[i].joints) &&
      intersectsModel(s.capabilities, arms)
    ) {
      if (inSequence(s)) halt(false);
      else
        emit({
          arms: s.arms.map((a, i) =>
            a.joints === arms[i].joints
              ? a
              : {
                  ...lockArm(a),
                  fault: "Clearance limit · reverse after reset",
                },
          ),
        });
      log("safety", "Simulated clearance reached · motion stopped", "WARN");
      return false;
    }
    emit({ arms });
    return true;
  }
  let pendingHold: string | undefined;
  function tick(dt: number) {
    clock += dt * 1000;
    if (s.connection !== "Online") return;
    if (s.mode === "Manual" && s.twist !== zero && clock - lastDrive > 450)
      stop();
    if (!driver) {
      if (!s.estop.latched && s.arms.length) {
        const seq = s.sequence;
        if (seq.state === "Running" && seq.index > 0) {
          const elapsed = seq.elapsed + dt;
          if (elapsed >= [0, 2, 3, 5, 2.1][seq.index]) nextStep();
          else emit({ sequence: { ...seq, elapsed } });
        }
        const arms = s.arms.map((a, i) =>
          tickArm(a, s.capabilities.arms[i], s.sequence, dt, clock),
        );
        if (arms.some((a, i) => a.fault && !s.arms[i].fault))
          log("safety", "Joint soft limit · motion stopped", "WARN");
        applySimulatedMotion(arms);
      }
      let { pose, twist, path, action } = s;
      if (!s.estop.latched && s.mode === "Manual" && twist !== zero) {
        const yaw = pose.yaw + dt * twist.z;
        const x =
            pose.x + dt * (twist.x * Math.cos(yaw) - twist.y * Math.sin(yaw)),
          y = pose.y + dt * (twist.x * Math.sin(yaw) + twist.y * Math.cos(yaw));
        if (free(map, x, y)) pose = { x, y, yaw };
        else {
          twist = zero;
          log("drive", "Obstacle clearance reached", "WARN");
        }
      }
      if (
        !s.estop.latched &&
        s.goal &&
        path.length &&
        s.mission.state !== "Paused" &&
        s.sequence.state !== "Paused"
      ) {
        const target = path[0],
          d = distance(pose, target),
          step = Math.min(d, dt * s.linearLimit),
          yaw = Math.atan2(target.y - pose.y, target.x - pose.x);
        const bearing = d < 0.001 ? s.goal.yaw : yaw,
          diff = Math.atan2(
            Math.sin(bearing - pose.yaw),
            Math.cos(bearing - pose.yaw),
          );
        const turn = Math.max(
          -s.angularLimit * dt,
          Math.min(s.angularLimit * dt, diff),
        );
        const advance = Math.abs(diff) < 0.15 ? step : 0;
        pose = {
          x: pose.x + advance * Math.cos(yaw),
          y: pose.y + advance * Math.sin(yaw),
          yaw: pose.yaw + turn,
        };
        twist = { x: advance / dt, y: 0, z: turn / dt };
        if (d < 0.001) {
          if (path.length > 1) path = path.slice(1);
          else if (Math.abs(diff) < 0.02) {
            arrive();
            pose = s.pose;
            path = s.path;
            twist = zero;
          }
        }
      }
      if (action?.state === "Running" && !s.estop.latched) {
        const def = actions.find((d) => d.id === action!.id)!;
        action = {
          ...action,
          progress: Math.min(
            def.id === "dock" && s.goal ? 95 : 100,
            (clock - actionTime) / (def.duration * 10),
          ),
        };
        if (action.progress >= 100) {
          action.state = "Complete";
          if (def.id === "dock") charge = action.value;

          if (def.id === "scan")
            pose = { ...pose, yaw: pose.yaw + (action.value * Math.PI) / 180 };
          log(
            "actions",
            def.name +
              " complete · " +
              (def.parameter + " " + action.value + def.unit),
          );
        }
      }
      const linear = Math.hypot(twist.x, twist.y),
        angular = twist.z,
        current =
          1.6 +
          linear * 3 +
          Math.abs(angular) * 0.6 +
          Math.sin(clock / 330) * 0.09;
      const battery = s.telemetry.battery;
      emit({
        pose,
        path,
        twist,
        action,
        telemetry: {
          ...s.telemetry,
          time: clock,
          linear,
          angular,
          current,
          battery: charge > battery ? Math.min(charge, battery + dt) : battery,
          latency: 12 + Math.round(Math.sin(clock / 1300) * 2),
          motors: s.telemetry.motors.map((m, i) => ({
            ...m,
            load: Math.round(7 + current * 6 + i * 2),
          })),
        },
      });
    }
    if (clock - lastSample >= 200) {
      lastSample = clock;
      const { linear, angular, current } = s.telemetry;
      emit({
        samples: [
          ...s.samples.slice(-149),
          {
            time: clock,
            linear,
            angular,
            current,
            arms: Object.fromEntries(
              s.arms.map((a) => [a.id, { torques: a.torques, force: a.force }]),
            ),
          },
        ],
        ...(!driver ? { scan: scan(map, s.pose) } : {}),
      });
    }
  }
  function filteredLogs() {
    return s.logs.filter(
      (l) =>
        (s.ui.source === "ALL" || l.subsystem === s.ui.source) &&
        (s.ui.level === "ALL" || l.level === s.ui.level) &&
        (l.source + " " + l.message)
          .toLowerCase()
          .includes(s.ui.keyword.trim().toLowerCase()),
    );
  }
  function busy() {
    return (
      !!s.goal ||
      s.action?.state === "Running" ||
      s.mission.state === "Running" ||
      s.mission.state === "Paused"
    );
  }
  async function dispatch(c: Command, signal?: AbortSignal) {
    if (c.type === "estop") {
      halt(true);
      send(c);
      send({ type: "zero" });
      ui({ settings: false, tool: "Pan", commands: false, orbit: false });
      sound.play("stop");
      log("safety", "E-Stop latched · motion and tasks interrupted", "ERROR");
      return;
    }
    if (c.type === "zero") {
      if ((s.mode === "Manual" && s.twist !== zero) || s.estop.latched) stop();
      return;
    }
    if (c.type === "arm" && c.op === "stop") {
      if (!s.arms.some((a) => a.id === c.id)) return;
      if (pendingHold === c.id) pendingHold = undefined;
      if (!driver)
        emit({ arms: s.arms.map((a) => (a.id === c.id ? stopped(a) : a)) });
      send(c);
      return;
    }
    if (signal?.aborted) return;
    switch (c.type) {
      case "sound": {
        if (s.ui.sound) {
          sound.close();
          ui({ sound: false });
        } else if (sound.open()) {
          ui({ sound: true });
          sound.play("step");
        } else emit({ notice: "Audio unavailable in this browser" });
        return;
      }
      case "pack":
        if (!packKeys.includes(c.value)) return;
        if (s.pack !== c.value) sound.play("pack");
        emit({
          pack: c.value,
          theme: packs[c.value].mode,
          ui: { ...s.ui, previewPack: null },
        });
        persist("pack", c.value);
        return;
      case "preview-pack":
        if (c.value && !packKeys.includes(c.value)) return;
        emit({
          theme: packs[c.value ?? s.pack].mode,
          ui: { ...s.ui, previewPack: c.value },
        });
        return;
      case "commands":
      case "showcase":
        if (s.estop.confirming || s.ui.settings) return;
        if (c.type === "showcase" || c.value) {
          if (s.mode === "Manual" && s.twist !== zero) stop();
          stopJog();
        }
        if (c.type === "showcase")
          ui({
            showcase: !s.ui.showcase,
            commands: false,
            inspect: null,
            pinned: null,
            tool: "Pan",
            swapped: false,
            feed: false,
          });
        else ui({ commands: c.value, inspect: null });
        return;
      case "inspect": {
        const hit = c.value;
        if (!hit) {
          ui({ inspect: null, ...(c.pin ? { pinned: null } : {}) });
          return;
        }
        const target = s.arms.find((a) => a.id === hit.id);
        if (
          !target ||
          !Number.isInteger(hit.index) ||
          hit.index < 0 ||
          hit.index >= target.joints.length ||
          s.ui.commands ||
          s.ui.showcase
        )
          return;
        if (s.selected !== hit.id && (s.arms.some((a) => a.jog) || pendingHold))
          return;
        emit({
          selected: hit.id,
          ui: {
            ...s.ui,
            joint: hit.index,
            inspect: hit,
            pinned: c.pin
              ? hit
              : s.ui.pinned?.id === hit.id
                ? s.ui.pinned
                : null,
          },
        });
        return;
      }
      case "view":
        ui({
          mapView: false,
          feed: false,
          orbit: false,
          view: { angle: c.value, revision: s.ui.view.revision + 1 },
        });
        return;
      case "orbit":
        ui({ mapView: false, feed: false, orbit: !s.ui.orbit, inspect: null });
        return;
      case "workspace":
        if (!workspaces(s.capabilities).includes(c.value)) return;
        if (s.mode === "Manual" && s.twist !== zero) stop();
        stopJog();
        emit({ workspace: c.value });
        ui({
          inspect: null,
          pinned: null,
          orbit: false,
          feed: false,
          mapView: c.value === "Base" || !s.arms.length,
          tool: "Pan",
          swapped: false,
          collapsed: false,
          mini: true,
          channel:
            c.value === "Arms" || !s.capabilities.base?.enabled
              ? "arm"
              : "angular",
        });
        return;
      case "select-arm":
        if (!s.arms.some((a) => a.id === c.value)) return;
        stopJog();
        emit({ selected: c.value });
        ui({ joint: 0, inspect: null, pinned: null });
        return;
      case "preset": {
        const cap = c.value === "Custom" ? capabilities : profiles[c.value];
        if (!hardware.includes(c.value) || s.protocol !== "Mock") return;
        halt(s.estop.latched);
        emit({
          ...initial,
          ...layout(cap),
          hardware: c.value,
          mode: s.estop.latched ? "Idle" : "Manual",
          samples: [],
          logs: [],
        });
        ui({
          tool: "Pan",
          swapped: false,
          collapsed: false,
          inspect: null,
          pinned: null,
          feed: false,
          orbit: false,
          armView: "Head RGB",
          mapView: true,
          mini: true,
          source: "ALL",
          joint: 0,
          channel: cap.base?.enabled ? "angular" : "arm",
        });
        log("safety", c.value + " · simulation reset");
        return;
      }
      case "connect":
        connect(c.protocol, c.host);
        return;
      case "accent":
        emit({ accent: c.value });
        persist("accent", c.value);
        ui({ previewAccent: null });
        return;
      case "preview-accent":
        ui({ previewAccent: c.value });
        return;
      case "ui":
        ui(c.value);
        if (c.value.stream || c.value.armView) send(c);
        return;
      case "copy":
        try {
          await navigator.clipboard.writeText(
            filteredLogs()
              .map((l) =>
                [
                  new Date(l.time).toISOString(),
                  l.level,
                  l.source,
                  l.message,
                ].join("  "),
              )
              .join("\n"),
          );
          emit({ notice: "Filtered logs copied" });
        } catch {
          emit({
            notice: "Clipboard unavailable. Allow clipboard access and retry.",
          });
        }
        return;
      case "request-release":
        if (s.estop.latched && s.connection === "Online")
          emit({ estop: { ...s.estop, confirming: true } });
        return;
      case "dismiss-release":
        emit({ estop: { ...s.estop, confirming: false } });
        return;
      case "release":
        if (s.estop.confirming && s.connection === "Online") {
          if (driver) {
            emit({
              estop: { latched: true, confirming: false, releasing: true },
            });
            send(c);
          } else {
            halt(false);
            log("safety", "E-Stop released · idle until a new command");
          }
        }
        return;
    }
    if (s.estop.latched || s.connection !== "Online") return;
    if (c.type === "sequence") {
      cycle(c.value);
      return;
    }
    if (c.type === "arm") {
      const i = s.arms.findIndex((a) => a.id === c.id);
      if (i < 0) return;
      if (inSequence(s)) return;
      const a = s.arms[i],
        next = applyArm(a, s.capabilities.arms[i], c, armLocked(s));
      if (next === a) {
        log(
          "safety",
          baseActive(s)
            ? "Base active · arm controls locked"
            : "Command blocked · check enable and motion state",
          "WARN",
        );
        return;
      }
      if (next.fault && next.fault !== a.fault) {
        log("safety", next.fault, "WARN");
        if (driver) return;
      }
      if (driver && c.op === "jog" && !c.value.step) {
        if (pendingHold) return;
        pendingHold = c.id;
      }
      if (c.op === "disable" && pendingHold === c.id) pendingHold = undefined;
      if (
        !driver &&
        !applySimulatedMotion(s.arms.map((v) => (v === a ? next : v)))
      )
        return;
      send(c);
      if (c.op === "jog" && c.value.step && !next.fault) sound.play("step");
      if (!["speed", "target", "opening"].includes(c.op))
        log(
          "arms",
          s.capabilities.arms[i].label +
            " · " +
            (c.op === "active" ? (c.value ? "tool on" : "tool off") : c.op),
        );
      return;
    }
    if (!s.capabilities.base?.enabled || baseLocked(s) || pendingHold) {
      if (c.type === "stop-nav" && inSequence(s)) cycle("Cancel");
      else log("safety", "Base locked · stop arm or sequence first", "WARN");
      return;
    }
    if (c.type === "limits") {
      const linearLimit = c.linear ?? s.linearLimit,
        angularLimit = c.angular ?? s.angularLimit;
      if (
        linearLimit >= 0.1 &&
        linearLimit <= 2 &&
        angularLimit >= 0.1 &&
        angularLimit <= 3
      )
        emit({ linearLimit, angularLimit });
      return;
    }
    if (c.type === "drive") {
      if (
        s.ui.commands ||
        s.ui.showcase ||
        s.workspace !== "Base" ||
        s.mode !== "Manual" ||
        busy()
      )
        return;
      const { x, y, z } = c.value,
        n = Math.max(1, Math.hypot(x, y));
      if (!Number.isFinite(n + z)) {
        stop();
        return;
      }
      lastDrive = clock;
      charge = 0;
      const twist = {
        x: (x / n) * s.linearLimit,
        y: s.capabilities.base?.holonomic ? (y / n) * s.linearLimit : 0,
        z: Math.max(-1, Math.min(1, z)) * s.angularLimit,
      };
      emit({ twist });
      send({ type: "drive", value: twist });
      return;
    }
    if (c.type === "mode") {
      if (busy() && c.value !== "Idle") {
        log("safety", "Stop the current task before changing mode", "WARN");
        return;
      }
      if (c.value === "Idle") halt(false);
      stop();
      if (!driver) emit({ mode: c.value });
      send(c);
      log("drive", c.value + " mode requested");
      return;
    }
    if (
      c.type === "point" &&
      !Number.isFinite(c.value.x + c.value.y + c.value.yaw)
    )
      return;
    if (c.type === "action") {
      const def = actions.find((d) => d.id === c.id);
      if (
        !def ||
        busy() ||
        !Number.isFinite(c.value) ||
        c.value < def.min ||
        c.value > def.max
      )
        return;
      stop();
      actionTime = clock;
      charge = 0;
      if (!driver && c.id === "dock") {
        navigate(home, false);
        if (!s.goal) return;
      }
      if (!driver)
        emit({
          action: { id: c.id, value: c.value, state: "Running", progress: 0 },
        });
      send(c);
      log(
        "actions",
        def.name + " started · " + def.parameter + " " + c.value + def.unit,
      );
      return;
    }
    if (c.type === "cancel-action") {
      if (s.action?.state === "Running") {
        if (!driver) {
          stop();
          emit({
            goal: null,
            path: [],
            action: { ...s.action, state: "Cancelled" },
          });
        }
        send(c);
        log("actions", "Action cancelled", "WARN");
      }
      return;
    }
    if (s.action?.state === "Running") return;
    if (busy() && !["stop-nav", "mission", "loop"].includes(c.type)) {
      log("planner", "Cancel navigation to edit the route", "WARN");
      return;
    }
    if (driver) {
      if (c.type === "point") stop();
      send(c);
      return;
    }
    const m = s.mission;
    switch (c.type) {
      case "point": {
        if (!free(map, c.value.x, c.value.y)) {
          log("planner", "Blocked cell. Choose a clear position.", "WARN");
          return;
        }
        if (c.tool === "Waypoint") {
          emit({
            mission: {
              ...m,
              index: 0,
              state: "Ready",
              points: [...m.points, { ...c.value, id: ++waypoint }],
            },
          });
          emit({ workspace: "Mission" });
          log("mission", "Waypoint added · " + (m.points.length + 1));
          return;
        }
        stop();
        charge = 0;
        if (c.tool === "2D Pose") {
          emit({ pose: c.value, scan: scan(map, c.value) });
          log("localization", "Initial pose updated");
        } else navigate(c.value, false);
        ui({ tool: "Pan" });
        return;
      }
      case "clear":
      case "delete":
        emit({
          mission: {
            ...m,
            index: 0,
            state: "Ready",
            points:
              c.type === "clear" ? [] : m.points.filter((p) => p.id !== c.id),
          },
        });
        return;
      case "loop":
        emit({ mission: { ...m, loop: c.value } });
        return;
      case "stop-nav":
      case "mission":
        if (c.type === "stop-nav" || c.value === "Cancel") {
          stop();
          emit({
            goal: null,
            path: [],
            mission: { ...m, state: "Cancelled", index: 0 },
          });
          log("planner", "Navigation cancelled", "WARN");
          return;
        }
        if (c.value === "Pause" && m.state === "Running") {
          stop();
          emit({ mission: { ...m, state: "Paused" } });
          log("mission", "Patrol paused");
          return;
        }
        if (
          c.value === "Start" &&
          m.points.length &&
          (!s.goal || m.state === "Paused")
        ) {
          const index = m.state === "Paused" ? m.index : 0;
          emit({ mission: { ...m, index } });
          navigate(m.points[index], true);
        }
    }
  }
  const api: RobotAdapter = {
    getSnapshot: () => s,
    actions,
    hardware,
    accentPresets: presets,
    endpoints,
    filteredLogs,
    dispatch,
    subscribe(fn) {
      listeners.add(fn);
      if (!interval) {
        if (options?.protocol && options.protocol !== "Mock")
          connect(options.protocol, endpoints[options.protocol]);
        clock = Date.now();
        let last = performance.now();
        interval = setInterval(() => {
          const now = performance.now();
          tick(Math.min(0.1, Math.max(0.001, (now - last) / 1000)));
          last = now;
        }, 50);
      }
      return () => {
        listeners.delete(fn);
        if (!listeners.size) {
          clearInterval(interval);
          interval = undefined;
          sound.close();
          ui({ sound: false });
          stopJog();
          stop();
          if (busy() || baseLocked(s) || s.arms.some((a) => a.enabled))
            halt(s.estop.latched);
          epoch++;
          driver?.close();
          driver = undefined;
        }
      };
    },
  };
  return { ...api, tick };
}
