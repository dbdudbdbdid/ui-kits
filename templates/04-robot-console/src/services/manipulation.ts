import type {
  ArmSpec,
  ArmState,
  ArmCommand,
  RobotCapabilities,
  Snapshot,
  ToolPose,
  Jog,
  Sequence,
  Workspace,
  Teaching,
} from "./contracts";

import { forward, inverse, rad, standardLinks } from "./kinematics";
function six(
  id: string,
  label: string,
  endEffector: ArmSpec["endEffector"],
): ArmSpec {
  return {
    id,
    label,
    endEffector,
    dof: 6,
    linkLengths: [...standardLinks],
    mountOffset:
      label === "Fixed Arm"
        ? [0, 0, 195]
        : [0, id === "left" ? 280 : -280, 778],
    mountYaw: label === "Fixed Arm" ? 0 : id === "left" ? 49 : -49,
    joints: [170, 120, 150, 180, 120, 175].map((max, i) => ({
      name: id + "_joint_" + (i + 1),
      min: -max,
      max,
      home: [0, -38, 68, 0, 42, id === "left" ? 15 : -15][i],
    })),
  };
}
const left = six("left", "Left Arm", "gripper"),
  right = six("right", "Right Arm", "force-tool");
const base = { enabled: true, holonomic: true };
export const profiles: Record<string, RobotCapabilities> = {
  "Mobile Dual-Arm": { base, arms: [left, right] },
  "Mobile Base Only": { base, arms: [] },
  "Fixed 6-DOF Arm": { arms: [six("left", "Fixed Arm", "gripper")] },
};
export function workspaces(c: RobotCapabilities): Workspace[] {
  const list: Workspace[] = [];
  if (c.base?.enabled) list.push("Base");
  if (c.arms.length) list.push("Arms");
  if (list.length) list.push("Mission");
  return list;
}
export function validConfig(c: RobotCapabilities) {
  return (
    Array.isArray(c.arms) &&
    workspaces(c).length > 0 &&
    new Set(c.arms.map((a) => a.id)).size === c.arms.length &&
    c.arms.every(
      (a) =>
        a.id &&
        a.label &&
        ["gripper", "force-tool", "io"].includes(a.endEffector) &&
        (a.mountOffset === undefined ||
          (Array.isArray(a.mountOffset) &&
            a.mountOffset.length === 3 &&
            a.mountOffset.every(Number.isFinite) &&
            a.mountOffset[2] >= (c.base?.enabled ? 500 : 65))) &&
        (a.mountYaw === undefined || Number.isFinite(a.mountYaw)) &&
        (a.linkLengths === undefined ||
          (Array.isArray(a.linkLengths) &&
            a.linkLengths.length === 6 &&
            a.linkLengths.every(
              (l, i) =>
                Number.isFinite(l) && l >= [100, 200, 165, 62, 70, 50][i],
            ))) &&
        Array.isArray(a.joints) &&
        a.dof === a.joints.length &&
        a.dof > 0 &&
        a.joints.every(
          (j) =>
            j.name &&
            Number.isFinite(j.home + j.min + j.max) &&
            j.min < j.max &&
            j.min <= j.home &&
            j.home <= j.max,
        ),
    )
  );
}
export function newSequence(c: RobotCapabilities): Sequence {
  return {
    steps:
      c.base?.enabled && c.arms.length === 2
        ? [
            "Navigate to Wall Station",
            "Lock Base Brake",
            "Align Fiducial Tag",
            "Dual-Arm Execute",
            "Stow Arms",
          ]
        : [],
    index: 0,
    elapsed: 0,
    state: "Ready",
  };
}
export const inSequence = (s: Snapshot) =>
  s.sequence.state === "Running" || s.sequence.state === "Paused";
export const baseActive = (s: Snapshot) =>
  !!s.capabilities.base?.enabled &&
  (s.awaiting === "base" ||
    !!s.goal ||
    s.action?.state === "Running" ||
    s.mission.state === "Running" ||
    s.mission.state === "Paused" ||
    !!(
      s.twist.x ||
      s.twist.y ||
      s.twist.z ||
      s.telemetry.linear ||
      s.telemetry.angular
    ));
export const moving = (a: ArmState) => !!(a.jog || a.move || a.active);
export const baseLocked = (s: Snapshot) =>
  s.awaiting === "arms" ||
  s.awaiting === "sequence" ||
  s.arms.some(moving) ||
  inSequence(s);
export const armLocked = (s: Snapshot) =>
  s.awaiting === "sequence" || baseActive(s) || inSequence(s);
export const armViews = (c: RobotCapabilities) =>
  [
    "Head RGB",
    ...(c.arms.length ? ["Left Wrist"] : []),
    ...(c.arms.length > 1 ? ["Right Wrist"] : []),
    "Tag / Overlay",
    "Joint view",
  ] as const;

function offset(t: ToolPose, j: Jog, d: number) {
  const result: ToolPose = [...t];
  if (j.frame === "Base") {
    result[j.axis] += d;
    return result;
  }
  const [r, p, y] = t.slice(3).map((a) => a * rad);
  const [sr, sp, sy] = [r, p, y].map(Math.sin),
    [cr, cp, cy] = [r, p, y].map(Math.cos);
  const columns = [
    [cy * cp, sy * cp, -sp],
    [cy * sp * sr - sy * cr, sy * sp * sr + cy * cr, cp * sr],
    [cy * sp * cr + sy * sr, sy * sp * cr - cy * sr, cp * cr],
  ];
  columns[j.axis % 3].forEach(
    (v, i) => (result[i + (j.axis < 3 ? 0 : 3)] += d * v),
  );
  return result;
}
export function newArm(spec: ArmSpec): ArmState {
  const joints = spec.joints.map((j) => j.home);
  return {
    id: spec.id,
    enabled: false,
    fault: null,
    speed: 35,
    joints,
    tcp: forward(spec, joints),
    torques: joints.map(() => 0),
    force: 0,
    target: 12,
    active: false,
    opening: 64,
    jog: null,
    move: null,
    poses: [],
  };
}
export function stopped(a: ArmState): ArmState {
  return { ...a, active: false, force: 0, jog: null, move: null };
}
export function lockArm(a: ArmState) {
  return { ...stopped(a), enabled: false, torques: a.joints.map(() => 0) };
}
function limit(spec: ArmSpec, q: number[]) {
  return q.some(
    (v, i) =>
      !Number.isFinite(v) || v < spec.joints[i].min || v > spec.joints[i].max,
  );
}
function advance(a: ArmState, spec: ArmSpec, j: Jog, d: number): ArmState {
  let joints = [...a.joints];
  if (j.space === "Joint") joints[j.axis] += j.sign * d;
  else joints = inverse(spec, offset(a.tcp, j, j.sign * d), a.joints);
  if (limit(spec, joints))
    return {
      ...lockArm(a),
      fault: "Soft limit · reverse direction after reset",
    };
  return { ...a, joints, tcp: forward(spec, joints) };
}
export function applyArm(
  a: ArmState,
  spec: ArmSpec,
  c: ArmCommand,
  locked: boolean,
): ArmState {
  if (c.op === "disable") return lockArm(a);
  if (c.op === "stop") return stopped(a);
  if (locked) return a;
  if (c.op === "clear-fault")
    return a.fault ? { ...lockArm(a), fault: null } : a;
  if (a.fault) return a;
  if (c.op === "enable") return { ...a, enabled: true };
  if (c.op === "speed" && c.value >= 5 && c.value <= 100)
    return { ...a, speed: c.value };
  if (c.op === "delete")
    return { ...a, poses: a.poses.filter((p) => p.id !== c.value) };
  if (c.op === "record" && !moving(a)) {
    const id = (a.poses.at(-1)?.id ?? 0) + 1;
    return { ...a, poses: [...a.poses, { id, joints: a.joints, tcp: a.tcp }] };
  }
  if (!a.enabled) return a;
  if (
    c.op === "target" &&
    spec.endEffector === "force-tool" &&
    c.value >= 1 &&
    c.value <= 40
  )
    return { ...a, target: c.value };
  if (c.op === "active" && spec.endEffector !== "gripper" && !a.jog && !a.move)
    return { ...a, active: c.value, force: 0 };
  if (moving(a)) return a;
  if (
    c.op === "opening" &&
    spec.endEffector === "gripper" &&
    c.value >= 0 &&
    c.value <= 100
  )
    return { ...a, opening: c.value };
  if (c.op === "jog") {
    const j = c.value;
    if (
      !Number.isInteger(j.axis) ||
      j.axis < 0 ||
      j.axis >= (j.space === "Joint" ? spec.dof : Math.min(6, spec.dof)) ||
      ![1, -1].includes(j.sign) ||
      ![0, 0.1, 1, 5].includes(j.step)
    )
      return a;
    const next = advance(a, spec, j, j.step || 0.001);
    return j.step || next.fault ? next : { ...a, jog: j };
  }
  if (
    c.op === "home" ||
    c.op === "stow" ||
    c.op === "MoveJ" ||
    c.op === "MoveL"
  ) {
    const home = newArm(spec);
    const folded = home.joints.map((v, i) => [0, -48, 104, 0, 15, 0][i] ?? v);
    const to: Teaching | undefined =
      c.op === "stow"
        ? { id: 0, joints: folded, tcp: forward(spec, folded) }
        : c.op === "home"
          ? { id: 0, joints: home.joints, tcp: home.tcp }
          : a.poses.find((t) => "value" in c && t.id === c.value);
    if (to && !limit(spec, to.joints))
      return {
        ...a,
        move: {
          kind: c.op === "stow" ? "Stow" : c.op === "home" ? "Home" : c.op,
          to,
        },
      };
  }
  return a;
}
export function tickArm(
  a: ArmState,
  spec: ArmSpec,
  seq: Sequence,
  dt: number,
  time: number,
) {
  if (!a.enabled || a.fault) return a;
  let next = a;
  const speed = (dt * a.speed) / 100;
  if (a.jog)
    next = advance(
      a,
      spec,
      a.jog,
      speed * (a.jog.space === "Cartesian" && a.jog.axis < 3 ? 100 : 48),
    );
  if (a.move) {
    const { to, kind } = a.move,
      linear = kind === "MoveL";
    const start = linear ? a.tcp : a.joints,
      end = linear ? to.tcp : to.joints;
    const deltaAt = (v: number, i: number) =>
      linear && i >= 3 ? ((end[i] - v + 540) % 360) - 180 : end[i] - v;
    const delta = Math.max(
      ...start.map((v, i) => Math.abs(deltaAt(v, i))),
      0.001,
    );
    const fraction = Math.min(1, (speed * (linear ? 150 : 75)) / delta);
    const interpolate = (v: number, i: number) => v + deltaAt(v, i) * fraction;
    const joints =
      fraction === 1
        ? to.joints
        : linear
          ? inverse(spec, start.map(interpolate) as ToolPose, a.joints)
          : start.map(interpolate);
    next = limit(spec, joints)
      ? { ...lockArm(a), fault: "Soft limit" }
      : {
          ...a,
          joints,
          tcp: forward(spec, joints),
          move: fraction === 1 ? null : a.move,
        };
  }
  if (seq.state === "Running" && seq.index >= 2) {
    const factor =
      seq.index === 2
        ? Math.min(1, seq.elapsed / 2)
        : seq.index === 3
          ? 1
          : Math.max(0, 1 - seq.elapsed / 2);
    const joints = spec.joints.map(
      (j, i) =>
        j.home +
        (seq.index === 2
          ? ((seq.initialJoints?.[spec.id]?.[i] ?? j.home) - j.home) *
            (1 - factor)
          : 0) +
        factor *
          Math.min(18, (j.max - j.home) * 0.5) *
          [0.25, 1, 0.6, 0.3, 0.5, 0.7][i % 6],
    );
    next = {
      ...a,
      joints,
      tcp: forward(spec, joints),
      active: seq.index === 3 && spec.endEffector === "force-tool",
      opening: seq.index === 3 ? 18 : 64,
    };
  }
  if (!next.enabled) return next;
  const force =
    next.active && spec.endEffector === "force-tool"
      ? next.target + 0.16 * Math.sin(time / 120)
      : 0;
  const torques = next.joints.map(
    (angle, i) =>
      4 * Math.sin((angle + 12) * rad) +
      0.08 * Math.sin(time / 230 + i) +
      force * 0.12 +
      (angle - a.joints[i]) * 0.6,
  );
  return { ...next, torques, force };
}
