import type {
  ArmSpec,
  ToolPose,
  JointSpec,
  RobotCapabilities,
  ArmState,
} from "./contracts";

// All distances are in mm. The arm-local origin is the mounting flange, Z up.
export const rad = Math.PI / 180;
export const standardLinks: [number, number, number, number, number, number] = [
  154, 422, 312, 108, 115, 82,
];
export function axis(i: number) {
  return (["z", "y", "y", "x", "y", "x"] as const)[i] ?? "x";
}
export function rest(i: number) {
  return i === 1 ? -25 : i === 2 ? 22 : 0;
}
export function lengthAt(spec: ArmSpec, i: number) {
  return (spec.linkLengths ?? standardLinks)[i] ?? 65;
}
export function toolLength(spec: ArmSpec) {
  return spec.endEffector === "gripper"
    ? 152
    : spec.endEffector === "force-tool"
      ? 115
      : 60;
}
export function mount(
  spec: ArmSpec,
  mobile: boolean,
  index: number,
  count: number,
): [number, number, number] {
  return (
    spec.mountOffset ?? [0, (count - 1 - 2 * index) * 280, mobile ? 778 : 195]
  );
}
export function limitState(v: number, j: JointSpec) {
  const ratio = Math.min(j.max - v, v - j.min) / (j.max - j.min);
  return ratio <= 0.02 ? "critical" : ratio <= 0.07 ? "warning" : "normal";
}

type Matrix = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
function product(a: Matrix, b: Matrix) {
  return a.map((_, i) => {
    const row = i - (i % 3),
      col = i % 3;
    return a[row] * b[col] + a[row + 1] * b[col + 3] + a[row + 2] * b[col + 6];
  }) as Matrix;
}
function spin(k: "x" | "y" | "z", deg: number): Matrix {
  const c = Math.cos(deg * rad),
    s = Math.sin(deg * rad);
  if (k === "x") return [1, 0, 0, 0, c, -s, 0, s, c];
  if (k === "y") return [c, 0, s, 0, 1, 0, -s, 0, c];
  return [c, -s, 0, s, c, 0, 0, 0, 1];
}
function rotation(t: ToolPose) {
  return product(product(spin("z", t[5]), spin("y", t[4])), spin("x", t[3]));
}
function rpy(m: Matrix): [number, number, number] {
  const horizontal = Math.hypot(m[0], m[3]);
  return [
    horizontal > 1e-8 ? Math.atan2(m[7], m[8]) / rad : 0,
    Math.atan2(-m[6], horizontal) / rad,
    (horizontal > 1e-8 ? Math.atan2(m[3], m[0]) : Math.atan2(-m[1], m[4])) /
      rad,
  ];
}

type XYZ = [number, number, number];
export function forward(spec: ArmSpec, q: number[], points?: XYZ[]): ToolPose {
  let m = spin("z", 0),
    x = 0,
    y = 0,
    z = 0;
  for (let i = 0; i < q.length; i++) {
    m = product(m, spin(axis(i), q[i] + rest(i)));
    const l = lengthAt(spec, i),
      k = i === 0 ? 2 : 0;
    x += l * m[k];
    y += l * m[k + 3];
    z += l * m[k + 6];
    points?.push([x, y, z]);
  }
  m = product(m, spin("y", 90));
  const d = toolLength(spec);
  const pos: XYZ = [x + d * m[2], y + d * m[5], z + d * m[8]];
  points?.push(pos);
  return [...pos, ...rpy(m)];
}

// Invert the simulated spherical wrist, choosing the nearest equivalent branch.
// Extra coaxial rolls retain their seed angles. An unreachable target fails closed.
export function inverse(spec: ArmSpec, t: ToolPose, seed: number[]) {
  const invalid = () => seed.map(() => NaN);
  if (seed.length < 6) return invalid();
  const [z0, l1, l2, l3] = spec.linkLengths ?? standardLinks;
  const distal = seed
    .slice(4)
    .reduce((sum, _, i) => sum + lengthAt(spec, i + 4), toolLength(spec));
  const m = rotation(t);
  const x = t[0] - distal * m[2],
    y = t[1] - distal * m[5],
    z = t[2] - distal * m[8] - z0;
  const b = l2 + l3,
    cos = (x * x + y * y + z * z - l1 * l1 - b * b) / (2 * l1 * b);
  if (Math.abs(cos) > 1.0000001) return invalid();
  const nearest = (deg: number, i: number) =>
    deg + 360 * Math.round((seed[i] - deg) / 360);
  const extra = seed.slice(6).reduce((total, a) => total + a, 0);
  let best = invalid(),
    score = Infinity;
  for (const sign of [1, -1]) {
    const j1 = nearest(Math.atan2(y, x) / rad + (sign === 1 ? 0 : 180), 0);
    for (const elbow of [1, -1]) {
      const e = elbow * Math.acos(Math.min(1, Math.max(-1, cos)));
      const shoulder =
        Math.atan2(-z, sign * Math.hypot(x, y)) -
        Math.atan2(b * Math.sin(e), l1 + b * Math.cos(e));
      const local = product(
        product(spin("y", -(shoulder + e) / rad), spin("z", -j1)),
        product(m, spin("y", -90)),
      );
      for (const wrist of [1, -1]) {
        const sin = wrist * Math.hypot(local[1], local[2]);
        const roll =
          Math.abs(sin) < 1e-8
            ? seed[3]
            : Math.atan2(local[3] / sin, -local[6] / sin) / rad;
        const pitch = Math.atan2(sin, local[0]) / rad;
        const residual = product(
          spin("y", -pitch),
          product(spin("x", -roll), local),
        );
        const q = [
          j1,
          shoulder / rad - rest(1),
          e / rad - rest(2),
          roll,
          pitch,
          Math.atan2(residual[7], residual[8]) / rad - extra,
          ...seed.slice(6),
        ].map(nearest);
        const distance = q.reduce((sum, v, i) => sum + (seed[i] - v) ** 2, 0);
        if (distance < score) {
          score = distance;
          best = q;
        }
      }
    }
  }
  return best;
}

// Approximate swept housings with overlapping spheres for the simulator only.
// Do not use visual dimensions for protection on physical hardware.
export function intersectsModel(c: RobotCapabilities, arms: ArmState[]) {
  const h = Math.max(
    480,
    ...c.arms.map((s, i) => mount(s, true, i, c.arms.length)[2]),
  );
  const samples: {
    x: number;
    y: number;
    z: number;
    r: number;
    arm: number;
    link: number;
  }[] = [];
  return arms.some((a, arm) => {
    const spec = c.arms[arm],
      mobile = !!c.base?.enabled;
    const [ox, oy, oz] = mount(spec, mobile, arm, arms.length);
    const yaw = (spec.mountYaw ?? 0) * rad,
      cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    const points: XYZ[] = [[0, 0, 0]];
    forward(spec, a.joints, points);
    for (let link = 0; link < points.length - 1; link++) {
      const [x0, y0, z0] = points[link],
        next = points[link + 1];
      const dx = next[0] - x0,
        dy = next[1] - y0,
        dz = next[2] - z0;
      const n = Math.min(128, Math.ceil(Math.hypot(dx, dy, dz) / 32));
      const r =
        link === a.joints.length
          ? spec.endEffector === "force-tool"
            ? 84
            : 62
          : ([90, 79, 66, 52, 45, 38][link] ?? 38);
      for (let i = 0; i <= n; i++) {
        const u = x0 + (dx * i) / n,
          v = y0 + (dy * i) / n;
        const x = ox + cos * u - sin * v,
          y = oy + sin * u + cos * v,
          z = oz + z0 + (dz * i) / n;
        if (link > 0) {
          if (z < r) return true;
          if (
            mobile &&
            z < 394 + r &&
            Math.abs(x) < 429 + r &&
            Math.abs(y) < 330 + r
          )
            return true;
          if (mobile && arms.length > 1) {
            const housing = Math.hypot(
              Math.max(0, Math.abs(x - 5) - 95),
              Math.max(0, Math.abs(y) - 161),
              Math.max(0, Math.abs(z - h - 190) - 57),
            );
            const lidar = Math.hypot(
              Math.max(0, Math.hypot(x, y) - 94),
              Math.max(0, Math.abs(z - h - 295) - 48),
            );
            const torso = Math.hypot(
              Math.max(0, Math.abs(x) - 132),
              Math.max(0, Math.abs(y) - 139),
              Math.max(0, z - h),
            );
            const neck = Math.hypot(
              Math.max(0, Math.abs(x + 24) - 75),
              Math.max(0, Math.abs(y) - 81),
              Math.max(0, z - h - 215),
            );
            if (Math.min(housing, lidar, torso, neck) < r) return true;
          }
          if (!mobile && z < oz + r && Math.hypot(u, v) < 132 + r) return true;
        }
        for (const p of samples) {
          if (p.arm === arm && link - p.link <= 2) continue;
          if ((x - p.x) ** 2 + (y - p.y) ** 2 + (z - p.z) ** 2 < (r + p.r) ** 2)
            return true;
        }
        samples.push({ x, y, z, r, arm, link });
      }
    }
    return false;
  });
}
