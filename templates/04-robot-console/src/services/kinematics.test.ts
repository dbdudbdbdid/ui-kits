import test from "node:test";
import assert from "node:assert/strict";
import { Euler, Quaternion, Vector3 } from "three";
import { createRobot, disposeGraph } from "../components/robot-model";
import { createMockAdapter } from "./mockAdapter";
import { profiles, validConfig } from "./manipulation";
import { forward, inverse, lengthAt, limitState, rad } from "./kinematics";
import type { ArmSpec, RobotCapabilities } from "./contracts";
const dual = profiles["Mobile Dual-Arm"];
const spec = dual.arms[0];
const origin = (node: import("three").Object3D) =>
  node.getWorldPosition(new Vector3());
test("hardware mapping and link validation reject malformed geometric parameters", () => {
  for (const config of Object.values(profiles)) assert.ok(validConfig(config));
  for (const patch of [
    { mountOffset: [0, 0] },
    { mountOffset: [0, 0, -1] },
    { mountYaw: NaN },
    { linkLengths: [4, 5] },
    { linkLengths: [0, 422, 312, 108, 115, 82] },
    { linkLengths: [154, Infinity, 312, 108, 115, 82] },
  ]) {
    const capabilities = { arms: [{ ...spec, ...patch }] } as RobotCapabilities;
    assert.equal(validConfig(capabilities), false);
    assert.throws(() => createMockAdapter(undefined, { capabilities }));
  }
});
test("all presets build the correct chassis, sensor, mount and end effectors", () => {
  for (const [name, cap] of Object.entries(profiles)) {
    const robot = createRobot(cap);
    try {
      const mobile = !!cap.base?.enabled;
      assert.equal(!!robot.root.getObjectByName("Chassis"), mobile);
      assert.equal(!!robot.root.getObjectByName("Range sensor"), mobile);
      assert.equal(
        robot.root.getObjectsByProperty("name", "Wheel").length,
        mobile ? 4 : 0,
      );
      assert.equal(!!robot.root.getObjectByName("Pedestal"), !mobile);
      assert.equal(robot.arms.length, cap.arms.length);
      for (const [i, a] of robot.arms.entries()) {
        assert.equal(
          a.fingers.length,
          cap.arms[i].endEffector === "gripper" ? 2 : 0,
          name,
        );
        assert.deepEqual(
          origin(a.joints[0]).toArray(),
          cap.arms[i].mountOffset,
        );
      }
    } finally {
      disposeGraph(robot.root);
    }
  }
});
test("nested pivots preserve joint distances and agree with the Adapter TCP and orientation", () => {
  const custom: ArmSpec = {
    ...spec,
    linkLengths: [165, 500, 380, 114, 97, 88],
    mountOffset: [12, 19, 755],
    mountYaw: 34,
  };
  const cap = { ...dual, arms: [custom] };
  const model = createRobot(cap);
  const { getSnapshot } = createMockAdapter(undefined, { capabilities: cap });
  const s = getSnapshot(),
    arm = model.arms[0],
    joints = arm.joints;
  try {
    for (const q of [
      [0, -38, 68, 0, 42, 15],
      [72, -13, 84, -23, 14, 8],
      [-49, 17, 43, 14, -37, -65],
    ]) {
      model.update(
        { ...s, arms: [{ ...s.arms[0], joints: q }] },
        "#2563eb",
        true,
      );
      joints.forEach((j, i) => {
        assert.equal(j.name, "J" + (i + 1));
        if (i > 0) {
          assert.equal(j.parent, joints[i - 1]);
          assert.ok(
            Math.abs(
              origin(j).distanceTo(origin(joints[i - 1])) -
                lengthAt(custom, i - 1),
            ) < 1e-6,
          );
        }
      });
      const tcp = forward(custom, q);
      const expected = new Vector3(...tcp.slice(0, 3))
        .applyAxisAngle(new Vector3(0, 0, 1), 34 * rad)
        .add(origin(joints[0]));
      assert.ok(expected.distanceTo(origin(arm.tip)) < 1e-6);
      const orientation = new Quaternion()
        .setFromAxisAngle(new Vector3(0, 0, 1), 34 * rad)
        .multiply(
          new Quaternion().setFromEuler(
            new Euler(tcp[3] * rad, tcp[4] * rad, tcp[5] * rad, "ZYX"),
          ),
        );
      assert.ok(
        orientation.angleTo(arm.tip.getWorldQuaternion(new Quaternion())) <
          1e-6,
      );
      const restored = inverse(custom, tcp, q);
      assert.ok(restored.every((v, i) => Math.abs(q[i] - v) < 1e-6));
    }
    assert.equal(arm.trace.geometry.drawRange.count, 3);
    model.update(s, "#2563eb", false);
    assert.equal(arm.trace.geometry.drawRange.count, 0);
  } finally {
    disposeGraph(model.root);
  }
});
test("the live model follows gripper, contact force, active arm, and both limit thresholds", () => {
  const model = createRobot(dual);
  const robot = createMockAdapter(),
    s = robot.getSnapshot();
  const [left, right] = model.arms;
  const [l, r] = s.arms;
  try {
    model.update(s, "#2563eb", false);
    assert.equal(left.rings[0].color.getHex(), 0x2563eb);
    assert.equal(right.vector.visible, false);
    const start = left.fingers[1].position.y;
    model.update(
      {
        ...s,
        selected: r.id,
        arms: [
          { ...l, opening: 0, joints: [152, ...l.joints.slice(1)] },
          { ...r, force: 9 },
        ],
      },
      "#ea580c",
      false,
    );
    assert.ok(left.fingers[1].position.y < start);
    assert.equal(right.rings[0].color.getHex(), 0xea580c);
    assert.equal(left.rings[0].color.getHex(), 0xf59e0b);
    assert.ok(right.vector.visible);
    const length = right.vector.scale.z;
    model.update(
      {
        ...s,
        arms: [
          { ...l, joints: [-169, ...l.joints.slice(1)] },
          { ...r, force: 22 },
        ],
      },
      "#059669",
      true,
    );
    assert.ok(right.vector.scale.z > length);
    assert.equal(left.rings[0].color.getHex(), 0xef4444);
    assert.equal(limitState(0, spec.joints[0]), "normal");
  } finally {
    disposeGraph(model.root);
  }
});
test("scene cleanup releases all unique geometries and materials exactly once", () => {
  const root = createRobot(dual).root;
  const resources = new Set<
    import("three").BufferGeometry | import("three").Material
  >();
  root.traverse((node) => {
    if ("geometry" in node && "material" in node) {
      const mesh = node as import("three").Mesh;
      resources.add(mesh.geometry);
      for (const m of Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material])
        resources.add(m);
    }
  });
  let releases = 0;
  resources.forEach((r) => r.addEventListener("dispose", () => releases++));
  disposeGraph(root);
  assert.equal(root.children.length, 0);
  assert.ok(releases > 0);
  assert.equal(resources.size, releases);
});

test("mock excludes floor and pedestal intersections during continuous shoulder motion", () => {
  const r = createMockAdapter();
  r.dispatch({ type: "preset", value: "Fixed 6-DOF Arm" });
  r.dispatch({ type: "arm", id: "left", op: "enable" });
  r.dispatch({
    type: "arm",
    id: "left",
    op: "jog",
    value: { space: "Joint", axis: 1, sign: 1, frame: "Base", step: 0 },
  });
  for (let i = 0; i < 240; i++) r.tick(0.05);
  const state = r.getSnapshot();
  assert.ok(state.arms[0].joints[1] > -38);
  assert.ok(state.arms[0].tcp[2] + 195 > 0);
  assert.equal(state.arms[0].jog, null);
  assert.match(state.notice, /clearance/);
});
