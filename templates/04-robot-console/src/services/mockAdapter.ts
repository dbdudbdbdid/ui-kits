import type {
  RobotAdapter,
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
    id: "gripper",
    name: "Gripper Toggle",
    parameter: "Force",
    value: 15,
    min: 1,
    max: 40,
    unit: "N",
    duration: 2,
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
  options?: { protocol?: Protocol; ros?: string; ws?: string },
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
    charge = 0,
    gripped = false;
  const entry = (
    source: string,
    message: string,
    level: LogEntry["level"] = "INFO",
    at = Date.now(),
  ) => ({ source, message, level, time: at, id: ++counter });
  const saved = preference("accent");
  const initial: RobotData = {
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
    protocol: "Mock",
    host: endpoints.Mock,
    connection: "Online",
    twist: zero,
    linearLimit: 0.8,
    angularLimit: 1.2,
    notice: "",
    estop: { latched: false, confirming: false, releasing: false },
    theme: preference("shadcn") === "light" ? "light" : "dark",
    accent: presets.find((p) => p.value === saved)?.value ?? "cobalt",
    ui: {
      previewAccent: null,
      tool: "Pan",
      stream: "Front RGB",
      panel: "Control",
      swapped: false,
      collapsed: false,
      drawer: true,
      diagnostics: "System Logs",
      level: "ALL",
      keyword: "",
      follow: true,
      channel: "angular",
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
    s = { ...s, ...p };
    listeners.forEach((fn) => fn());
  }
  function log(
    source: string,
    message: string,
    level: LogEntry["level"] = "INFO",
  ) {
    emit({
      logs: [...s.logs.slice(-299), entry(source, message, level)],
      notice: message,
    });
  }
  function ui(p: Partial<Snapshot["ui"]>) {
    emit({ ui: { ...s.ui, ...p } });
  }
  function send(cmd: Command) {
    try {
      driver?.send(cmd);
    } catch {
      disconnect("Command failed. Check the gateway and reconnect.");
    }
  }
  function stop() {
    emit({ twist: zero, telemetry: { ...s.telemetry, linear: 0, angular: 0 } });
    send({ type: "zero" });
  }
  function halt(latched: boolean) {
    emit({
      twist: zero,
      mode: "Idle",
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
    emit({ connection: "Offline", fps: 0, video: undefined });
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
    ui({ settings: false, tool: "Pan" });
    emit({
      protocol,
      host,
      connection: protocol === "Mock" ? "Online" : "Connecting",
      samples: [],
      fps: 0,
      video: undefined,
      logs: [],
    });
    if (protocol === "Mock") {
      emit({ ...initial, mode: "Idle", host: endpoints.Mock });
      log("bridge", "Local simulator ready");
      return;
    }
    emit({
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
          const { latched, log: message, ...patch } = data;
          if (latched === true && !s.estop.latched) halt(true);
          if (latched === false && s.estop.releasing) {
            halt(false);
            delete patch.mode;
            delete patch.goal;
            delete patch.path;
            delete patch.mission;
            delete patch.action;
          }
          if (s.estop.latched) {
            delete patch.goal;
            delete patch.path;
            delete patch.mode;
            delete patch.action;
            delete patch.mission;
          }
          emit({ ...patch, connection: "Online" });
          if (message) log("bridge", message);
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
    log("planner", "Destination reached");
  }

  function tick(dt: number) {
    clock += dt * 1000;
    if (s.connection !== "Online") return;
    if (s.mode === "Manual" && s.twist !== zero && clock - lastDrive > 450)
      stop();
    if (!driver) {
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
        s.mission.state !== "Paused"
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
          if (def.id === "gripper") gripped = !gripped;
          if (def.id === "scan")
            pose = { ...pose, yaw: pose.yaw + (action.value * Math.PI) / 180 };
          log(
            "actions",
            def.name +
              " complete · " +
              (def.id === "gripper"
                ? gripped
                  ? "closed"
                  : "open"
                : def.parameter + " " + action.value + def.unit),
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
          { time: clock, linear, angular, current },
        ],
        ...(!driver ? { scan: scan(map, s.pose) } : {}),
      });
    }
  }
  function filteredLogs() {
    return s.logs.filter(
      (l) =>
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
      ui({ settings: false, tool: "Pan" });
      log("safety", "E-Stop latched · motion and tasks interrupted", "ERROR");
      return;
    }
    if (c.type === "zero") {
      if (s.mode === "Manual" || s.estop.latched) stop();
      return;
    }
    if (signal?.aborted) return;
    switch (c.type) {
      case "connect":
        connect(c.protocol, c.host);
        return;
      case "theme":
        emit({ theme: s.theme === "dark" ? "light" : "dark" });
        persist("shadcn", s.theme);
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
        if (c.value.stream) send(c);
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
      if (s.mode !== "Manual" || busy()) return;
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
        y: (y / n) * s.linearLimit,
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
          ui({ panel: "Mission" });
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
          stop();
          epoch++;
          driver?.close();
          driver = undefined;
        }
      };
    },
  };
  return { ...api, tick };
}
