import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type {
  ThemePack,
  JointFocus,
  ArmSpec,
  RobotCapabilities,
  Snapshot,
} from "@/services/contracts";
import {
  axis,
  rest,
  rad,
  mount,
  lengthAt,
  toolLength,
  limitState,
} from "@/services/kinematics";

type Pos = [number, number, number];
type Axis = "x" | "y" | "z";
const darkAlloy = 0x46505c;
function group(p: T.Object3D, name: string, ...at: Pos) {
  const g = new T.Group();
  g.name = name;
  g.position.set(...at);
  p.add(g);
  return g;
}
function alloy(color: number, metalness = 0.38, roughness = 0.49) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
function solid(color: number) {
  return new T.MeshBasicMaterial({ color, toneMapped: false });
}
function mesh(
  p: T.Object3D,
  geometry: T.BufferGeometry,
  m: T.Material,
  ...at: Pos
) {
  const node = new T.Mesh(geometry, m);
  node.position.set(...at);
  node.castShadow = node.receiveShadow = m instanceof T.MeshStandardMaterial;
  p.add(node);
  return node;
}
function box(p: T.Object3D, m: T.Material, d: Pos, at: Pos, r = 0) {
  const geo = r ? new RoundedBoxGeometry(...d, 2, r) : new T.BoxGeometry(...d);
  return mesh(p, geo, m, ...at);
}
function drum(
  p: T.Object3D,
  m: T.Material,
  r: number,
  h: number,
  at: Pos,
  k: Axis = "z",
  top = r,
  n = 48,
) {
  const node = mesh(p, new T.CylinderGeometry(top, r, h, n), m, ...at);
  if (k === "z") node.rotation.x = Math.PI / 2;
  if (k === "x") node.rotation.z = -Math.PI / 2;
  return node;
}
function direction(k: Axis, d: number): Pos {
  return k === "x" ? [d, 0, 0] : k === "y" ? [0, d, 0] : [0, 0, d];
}
function fasteners(
  p: T.Group,
  m: T.Material,
  k: Axis,
  d: number,
  r: number,
  n = 6,
) {
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n,
      u = Math.cos(a) * r,
      v = Math.sin(a) * r;
    const at: Pos = k === "x" ? [d, u, v] : k === "y" ? [u, d, v] : [u, v, d];
    drum(p, m, r * 0.076, 3, at, k, r * 0.076, 6);
  }
}
function paint() {
  return {
    shell: new T.MeshPhysicalMaterial({
      color: 0xe0e4e9,
      metalness: 0.26,
      roughness: 0.45,
    }),
    trim: new T.MeshPhysicalMaterial({
      color: 0x989fa9,
      metalness: 0.38,
      roughness: 0.49,
    }),
    steel: alloy(0xb1bbc7, 0.62, 0.36),
    carbon: alloy(0x252a32, 0.15, 0.64),
    graphite: alloy(darkAlloy),
    rubber: alloy(0x15181e, 0.05, 0.85),
    glass: alloy(0x152231, 0.32, 0.22),
    accent: solid(0x3b82f6),
  };
}
type Paint = ReturnType<typeof paint>;

function sensor(p: T.Group, b: Paint, z: number, x = 0) {
  const head = group(p, "Range sensor", x, 0, z);
  drum(head, b.graphite, 94, 26, [0, 0, 13]);
  drum(head, b.glass, 83, 46, [0, 0, 49]);
  drum(head, b.steel, 86, 9, [0, 0, 76]);
  drum(head, b.carbon, 84, 13, [0, 0, 86], "z", 77);
  drum(head, b.graphite, 54, 4, [0, 0, 94]);
  fasteners(head, b.steel, "z", 93, 66);
  return head;
}
function chassis(root: T.Group, b: Paint, cap: RobotCapabilities) {
  const base = group(root, "Chassis", 0, 0, 0);
  box(base, b.carbon, [802, 554, 150], [0, 0, 135], 30);
  box(base, b.graphite, [842, 613, 112], [0, 0, 222], 28);
  box(base, b.rubber, [850, 652, 31], [0, 0, 266], 14);
  box(base, b.shell, [858, 660, 104], [0, 0, 327], 26);
  box(base, b.trim, [795, 595, 13], [0, 0, 380], 6);
  box(base, b.graphite, [747, 549, 8], [0, 0, 390], 4);
  for (const x of [-255, 255])
    for (const side of [-1, 1]) {
      const tire = group(base, "Wheel", x, side * 302, 126);
      drum(tire, b.rubber, 125, 88, [0, 0, 0], "y");
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * i) / 12;
        const tread = box(
          tire,
          b.carbon,
          [14, 82, 4],
          [124 * Math.sin(a), 0, 124 * Math.cos(a)],
          1,
        );
        tread.rotation.y = a;
        tread.rotateZ(0.21 * side);
      }
      drum(tire, b.graphite, 92, 12, [0, side * 43, 0], "y");
      drum(tire, b.steel, 72, 12, [0, side * 50, 0], "y");
      drum(tire, b.carbon, 53, 12, [0, side * 54, 0], "y");
      drum(tire, b.trim, 25, 8, [0, side * 62, 0], "y");
      fasteners(tire, b.steel, "y", 60 * side, 40);
    }
  for (const sign of [-1, 1]) {
    box(base, b.carbon, [15, 122, 44], [427, sign * 204, 326], 7);
    box(base, b.steel, [8, 94, 15], [437, sign * 204, 326], 4);
    box(base, b.carbon, [180, 10, 45], [0, sign * 328, 325], 5);
    for (let k = -3; k <= 3; k++)
      box(base, b.trim, [8, 4, 28], [k * 21, sign * 334, 325], 1).rotation.y =
        0.26;
    box(base, b.accent, [57, 11, 6], [337, sign * 16, 398], 2).rotation.z =
      -sign * 0.58;
  }
  box(base, b.carbon, [24, 194, 55], [416, 0, 174], 10);
  for (const y of [-65, 65]) drum(base, b.glass, 18, 12, [429, y, 174], "x");
  if (!cap.arms.length) {
    drum(base, b.trim, 154, 40, [0, 0, 414], "z", 124);
    sensor(base, b, 434);
    return;
  }
  const mounts = cap.arms.map((a, i) => mount(a, true, i, cap.arms.length));
  const height = Math.max(480, ...mounts.map((v) => v[2]));
  drum(base, b.steel, 198, 26, [0, 0, 407]);
  drum(base, b.carbon, 181, 29, [0, 0, 434]);
  box(base, b.shell, [248, 277, height - 446], [0, 0, (height + 446) / 2], 32);
  box(
    base,
    b.graphite,
    [18, 186, height - 490],
    [122, 0, (height + 446) / 2],
    8,
  );
  for (let i = 0; i < 6; i++)
    box(base, b.carbon, [6, 124, 9], [132, 0, 502 + i * 18], 2);
  for (const [x, y, z] of mounts) {
    const boom = group(base, "Shoulder support", x / 2, y / 2, z - 51);
    boom.rotation.z = Math.atan2(y, x);
    box(boom, b.trim, [Math.hypot(x, y) + 155, 170, 95], [0, 0, 0], 18);
    drum(base, b.carbon, 96, 23, [x, y, z - 11]);
  }
  if (cap.arms.length > 1) {
    box(base, b.graphite, [150, 162, 250], [-24, 0, height + 90], 16);
    box(base, b.shell, [190, 322, 114], [5, 0, height + 190], 29);
    box(base, b.glass, [15, 276, 76], [98, 0, height + 190], 7);
    for (const y of [-91, 91]) {
      drum(base, b.steel, 27, 9, [106, y, height + 190], "x");
      drum(base, b.carbon, 22, 12, [110, y, height + 190], "x");
      drum(base, b.glass, 15, 14, [113, y, height + 190], "x");
    }
    sensor(base, b, height + 247);
  }
}

function pedestal(p: T.Group, b: Paint, h: number) {
  drum(p, b.graphite, 206, 24, [0, 0, 12]);
  drum(p, b.steel, 181, 22, [0, 0, 35]);
  fasteners(p, b.carbon, "z", 46, 156, 8);
  drum(p, b.shell, 129, h - 56, [0, 0, h / 2 + 18], "z", 99);
  drum(p, b.carbon, 107, 18, [0, 0, h - 9]);
}

// Only the selected arm gets a thin silhouette, drawn behind the housing.
function outlined(part: T.Mesh, outline: T.Material) {
  const back = new T.Mesh(part.geometry, outline);
  part.add(back);
}
function pivot(
  node: T.Group,
  k: Axis,
  r: number,
  ring: T.Material,
  b: Paint,
  outline: T.Material,
) {
  const w = 2 * r;
  const housing = drum(node, b.graphite, r, w, [0, 0, 0], k);
  outlined(housing, outline);
  for (const sign of [-1, 1]) {
    const cap = group(node, "Bearing cap", 0, 0, 0);
    drum(cap, b.steel, r * 0.91, 8, direction(k, sign * (r + 3)), k);
    drum(cap, ring, r * 0.83, 7, direction(k, sign * (r + 8)), k);
    drum(cap, b.carbon, r * 0.7, 9, direction(k, sign * (r + 10)), k);
    drum(cap, b.trim, r * 0.44, 8, direction(k, sign * (r + 12)), k);
    fasteners(cap, b.steel, k, sign * (r + 15), r * 0.56);
  }
}
function arm(
  root: T.Group,
  spec: ArmSpec,
  index: number,
  cap: RobotCapabilities,
  b: Paint,
) {
  const mobile = !!cap.base?.enabled;
  const origin = mount(spec, mobile, index, cap.arms.length);
  if (!mobile)
    pedestal(group(root, "Pedestal", origin[0], origin[1], 0), b, origin[2]);
  const base = group(root, spec.id, ...origin);
  base.rotation.z = (spec.mountYaw ?? 0) * rad;
  const outline = new T.MeshBasicMaterial({
    side: T.BackSide,
    toneMapped: false,
  });
  outline.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      "vec3 transformed = position + normal * 3.1;",
    );
  };
  const joints: T.Group[] = [],
    rings: T.MeshBasicMaterial[] = [];
  let parent = base,
    offset: Pos = [0, 0, 0];
  for (let i = 0; i < spec.dof; i++) {
    const joint = group(parent, "J" + (i + 1), ...offset);
    joint.userData.focus = { id: spec.id, index: i } satisfies JointFocus;
    joints.push(joint);
    const l = lengthAt(spec, i);
    const beacon = new T.Mesh(
      new T.TorusGeometry([96, 99, 86, 65, 66, 54][i] ?? 52, 3, 8, 64),
      solid(0xfafafa),
    );
    if (axis(i) === "x") beacon.rotation.y = Math.PI / 2;
    if (axis(i) === "y") beacon.rotation.x = Math.PI / 2;
    beacon.userData.beacon = true;
    beacon.visible = false;
    joint.add(beacon);
    const ring = solid(darkAlloy);
    rings.push(ring);
    if (i === 0) {
      drum(joint, b.steel, 91, 18, [0, 0, 9]);
      drum(joint, b.carbon, 86, 25, [0, 0, 29]);
      drum(joint, ring, 87, 9, [0, 0, 44]);
      outlined(
        drum(joint, b.shell, 86, l - 48, [0, 0, (l + 48) / 2], "z", 71),
        outline,
      );
    } else if (i === 1 || i === 2) {
      const r = i === 1 ? 79 : 66;
      pivot(joint, "y", r, ring, b, outline);
      const a = r * 0.64,
        z = l - (i === 1 ? 40 : 14);
      const body = drum(
        joint,
        b.shell,
        r * 0.85,
        z - a,
        [(z + a) / 2, 0, 0],
        "x",
        r * 0.71,
      );
      outlined(body, outline);
      for (const side of [-1, 1]) {
        const rail = box(
          joint,
          b.trim,
          [l * 0.53, 8, r * 0.53],
          [l * 0.51, side * r * 0.75, 0],
          4,
        );
        rail.rotation.z = side * -0.035;
        box(
          joint,
          b.graphite,
          [l * 0.42, 5, r * 0.21],
          [l * 0.5, side * r * 0.81, 0],
          2,
        ).rotation.z = side * -0.035;
      }
      drum(joint, b.graphite, r * 0.86, 11, [a + 13, 0, 0], "x");
      drum(joint, b.trim, r * 0.76, 12, [z - 10, 0, 0], "x");
    } else if (i === 4) {
      pivot(joint, "y", 45, ring, b, outline);
      outlined(
        drum(joint, b.shell, 41, l - 20, [(l + 20) / 2, 0, 0], "x", 36),
        outline,
      );
    } else {
      const r = i === 3 ? 51 : 38;
      drum(joint, b.carbon, r, 12, [5, 0, 0], "x");
      drum(joint, ring, r + 1, 8, [15, 0, 0], "x");
      outlined(
        drum(joint, b.trim, r, l - 18, [(l + 18) / 2, 0, 0], "x", r * 0.91),
        outline,
      );
      drum(joint, b.graphite, r * 0.97, 11, [l - 7, 0, 0], "x");
      box(joint, b.carbon, [(l - 20) * 0.55, 7, 5], [l * 0.56, 0, r * 0.95], 2);
    }
    offset = direction(i === 0 ? "z" : "x", l);
    parent = joint;
  }
  const flange = group(parent, "Flange", ...offset);
  flange.rotation.y = Math.PI / 2;
  drum(flange, b.steel, 44, 15, [0, 0, 7]);
  const fingers: T.Group[] = [];
  if (spec.endEffector === "gripper") {
    box(flange, b.carbon, [68, 139, 56], [0, 0, 41], 9);
    box(flange, b.steel, [50, 127, 9], [0, 0, 71], 4);
    box(flange, b.graphite, [38, 120, 5], [0, 0, 77]);
    for (const sign of [-1, 1]) {
      const jaw = group(flange, "Finger", 0, sign * 30, 0);
      fingers.push(jaw);
      box(jaw, b.trim, [43, 26, 21], [0, 0, 86], 3);
      box(jaw, b.steel, [32, 14, 63], [0, 0, 120], 3);
      box(jaw, b.carbon, [31, 6, 37], [0, -sign * 9, 133], 2);
      for (const z of [102, 138])
        drum(jaw, b.graphite, 4, 3, [0, sign * 7, z], "y");
    }
  } else if (spec.endEffector === "force-tool") {
    drum(flange, b.graphite, 41, 48, [0, 0, 38]);
    drum(flange, b.steel, 50, 19, [0, 0, 69], "z", 79);
    drum(flange, b.carbon, 83, 12, [0, 0, 84]);
    drum(flange, b.trim, 86, 8, [0, 0, 94]);
    drum(flange, b.rubber, 80, 17, [0, 0, 106.5]);
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18;
      box(
        flange,
        b.graphite,
        [7, 5, 16],
        [80 * Math.cos(a), 80 * Math.sin(a), 106],
      ).rotation.z = a;
    }
  } else drum(flange, b.graphite, 36, 46, [0, 0, 37]);
  const tip = group(flange, "TCP", 0, 0, toolLength(spec));
  for (const [k, color] of [
    ["x", 0xef4444],
    ["y", 0x22c55e],
    ["z", 0x3b82f6],
  ] as const) {
    const paint = solid(color);
    drum(tip, paint, 2.6, 106, direction(k, 53), k, 2.6, 8);
    drum(tip, paint, 7, 23, direction(k, 114), k, 0, 12);
  }
  // Per-instance arrow geometry (ArrowHelper uses shared module-level resources).
  const vector = group(tip, "Fz", 0, 0, 0);
  const amber = solid(0xfbbf24);
  drum(vector, amber, 4, 1, [0, 0, 0.5]);
  drum(vector, amber, 13, 0.18, [0, 0, 1.09], "z", 0);
  vector.visible = false;
  const path = new T.BufferGeometry();
  const history = new T.BufferAttribute(new Float32Array(3 * 240), 3);
  path.setAttribute("position", history);
  path.setDrawRange(0, 0);
  const trace = new T.Line(path, new T.LineBasicMaterial());
  trace.frustumCulled = false;
  root.add(trace);
  let count = 0;
  const last = new T.Vector3(),
    position = new T.Vector3();
  function update(s: Snapshot, accent: string, trails: boolean) {
    const a = s.arms[index];
    const selected = a.id === s.selected;
    const focus = s.ui.inspect ?? s.ui.pinned;
    outline.visible = selected;
    outline.color.set(accent);
    for (let i = 0; i < joints.length; i++) {
      joints[i].rotation[axis(i)] = (rest(i) + a.joints[i]) * rad;
      const level = limitState(a.joints[i], spec.joints[i]);
      const hot = focus?.id === a.id && focus.index === i;
      rings[i].color.set(
        level === "critical"
          ? 0xef4444
          : level === "warning"
            ? 0xf59e0b
            : selected
              ? accent
              : 0x717784,
      );
      if (hot && level === "normal")
        rings[i].color.lerp(
          new T.Color(0xffffff),
          s.theme === "light" ? 0.17 : 0.68,
        );
      for (const child of joints[i].children)
        if (child.userData.beacon) child.visible = hot;
    }
    fingers.forEach(
      (f, i) => (f.position.y = (i ? 1 : -1) * (13 + 0.46 * a.opening)),
    );
    vector.visible =
      spec.endEffector === "force-tool" && Math.abs(a.force) > 0.05;
    vector.scale.z = Math.min(345, 85 + Math.abs(a.force) * 7);
    vector.rotation.x = a.force < 0 ? Math.PI : 0;
    vector.position.z = a.force >= 0 ? 132 : 0;
    trace.visible = trails;
    trace.material.color.set(selected ? accent : 0x8b939e);
    if (!trails) {
      count = 0;
      path.setDrawRange(0, 0);
      return;
    }
    tip.getWorldPosition(position);
    if (count && last.distanceToSquared(position) < 1) return;
    if (count === history.count) {
      history.array.copyWithin(0, 3);
      count--;
    }
    history.setXYZ(count++, position.x, position.y, position.z);
    last.copy(position);
    path.setDrawRange(0, count);
    history.needsUpdate = true;
  }
  return { joints, rings, tip, fingers, vector, trace, update };
}
export function createRobot(cap: RobotCapabilities) {
  const root = new T.Group();
  const b = paint();
  if (cap.base?.enabled) chassis(root, b, cap);
  const arms = cap.arms.map((a, i) => arm(root, a, i, cap, b));
  const edges: T.LineSegments[] = [];
  const edgeMat = new T.LineBasicMaterial({
    color: 0xd5edf7,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    toneMapped: false,
  });
  const targets: T.Mesh[] = [];
  root.traverse((node) => {
    if (
      node instanceof T.Mesh &&
      node.material instanceof T.MeshStandardMaterial
    )
      targets.push(node);
  });
  for (const mesh of targets) {
    if (
      ![b.shell, b.graphite, b.trim, b.steel].includes(
        mesh.material as T.MeshStandardMaterial,
      )
    )
      continue;
    mesh.geometry.computeBoundingSphere();
    if ((mesh.geometry.boundingSphere?.radius ?? 0) < 36) continue;
    const edge = new T.LineSegments(
      new T.EdgesGeometry(mesh.geometry, 28),
      edgeMat,
    );
    edge.visible = false;
    mesh.add(edge);
    edges.push(edge);
  }
  function style(pack: ThemePack) {
    const studio = pack === "obsidian",
      tech = pack === "instrument";
    for (const edge of edges) edge.visible = tech;
    b.shell.color.set(studio ? 0x50596a : tech ? 0x8ea2ad : 0xf4f3ed);
    b.shell.metalness = studio ? 0.84 : tech ? 0.48 : 0.18;
    b.shell.roughness = studio ? 0.32 : tech ? 0.61 : 0.46;
    // Satin ceramic and brushed collars catch the studio lights along the links.
    b.shell.anisotropy = pack === "atelier" ? 0.42 : 0;
    b.trim.anisotropy = pack === "atelier" ? 0.8 : 0;
    b.trim.color.set(studio ? 0x333a48 : tech ? 0x566472 : 0xbbbdbe);
    b.trim.metalness = studio ? 0.78 : 0.55;
    b.steel.color.set(studio ? 0x8491a2 : tech ? 0x93a9b7 : 0xb8b8b5);
    b.graphite.color.set(studio ? 0x252a33 : tech ? 0x384754 : 0x414245);
    b.graphite.roughness = studio ? 0.36 : 0.67;
    b.carbon.color.set(studio ? 0x171b22 : tech ? 0x222d35 : 0x323336);
  }
  return {
    root,
    style,
    targets,
    arms,
    update(s: Snapshot, accent: string, trails: boolean) {
      b.accent.color.set(accent);
      arms.forEach((a) => a.update(s, accent, trails));
    },
  };
}
export function disposeGraph(scene: T.Object3D) {
  const geometries = new Set<T.BufferGeometry>(),
    materials = new Set<T.Material>();
  scene.traverse((node) => {
    if (
      node instanceof T.Mesh ||
      node instanceof T.Line ||
      node instanceof T.Points
    ) {
      geometries.add(node.geometry);
      for (const material of Array.isArray(node.material)
        ? node.material
        : [node.material])
        materials.add(material);
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  scene.clear();
}

export function pickedJoint(hit: T.Object3D | undefined): JointFocus | null {
  for (let p: T.Object3D | null | undefined = hit; p; p = p.parent)
    if (p.userData.focus) return p.userData.focus;
  return null;
}
