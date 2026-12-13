import test from "node:test";
import assert from "node:assert/strict";
import { createMockAdapter, zero } from "./mockAdapter";
import { driveInput } from "./adapter";
import type { Command, Transport } from "./contracts";
const drive: Command = { type: "drive", value: { x: 1, y: 0, z: 0 } };
function advance(robot: ReturnType<typeof createMockAdapter>, n = 100) {
  for (let i = 0; i < n; i++) robot.tick(0.05);
}
test("stop is synchronous, latches across reconnect and blocks every motion source", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  r.dispatch(drive);
  r.tick(0.05);
  assert.ok(get().telemetry.linear > 0);
  r.dispatch({ type: "estop" });
  assert.deepEqual(get().twist, zero);
  assert.equal(get().telemetry.linear, 0);
  assert.equal(get().estop.confirming, false);
  const before = get().pose;
  for (const cmd of [
    drive,
    { type: "release" },
    { type: "mode", value: "Manual" },
    { type: "point", tool: "2D Pose", value: { x: 4, y: 5, yaw: 0 } },
    { type: "mission", value: "Start" },
    { type: "action", id: "imu", value: 100 },
  ] as Command[])
    r.dispatch(cmd);
  advance(r);
  assert.deepEqual(get().pose, before);
  assert.equal(get().action, null);
  assert.equal(get().goal, null);
  r.dispatch({ type: "connect", protocol: "Mock", host: "" });
  assert.ok(get().estop.latched);
  r.dispatch({ type: "request-release" });
  r.dispatch({ type: "dismiss-release" });
  r.dispatch({ type: "release" });
  assert.ok(get().estop.latched);
  r.dispatch({ type: "request-release" });
  r.dispatch({ type: "release" });
  assert.equal(get().estop.latched, false);
  assert.equal(get().mode, "Idle");
  r.dispatch(drive);
  assert.deepEqual(get().twist, zero);
});
test("keyboard and joystick release, focus loss, speed clamp and stale input stop", () => {
  const r = createMockAdapter(),
    control = driveInput(r);
  try {
    control.key("w", true);
    control.key("q", true);
    assert.ok(r.getSnapshot().twist.z > 0);
    control.key("q", false);
    assert.deepEqual(r.getSnapshot().twist, zero);
    control.move({ x: 2, y: 2, z: 0 });
    const { x, y } = r.getSnapshot().twist;
    assert.ok(Math.hypot(x, y) <= 0.801);
    control.release();
    assert.deepEqual(r.getSnapshot().twist, zero);
    r.dispatch(drive);
    advance(r, 12);
    assert.deepEqual(r.getSnapshot().twist, zero);
  } finally {
    control.release();
  }
});
test("localization rejects walls and navigation detours around shelving, including final yaw", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  r.dispatch({
    type: "point",
    tool: "2D Pose",
    value: { x: 4.6, y: 4, yaw: 0 },
  });
  assert.equal(get().pose.x, 4.6);
  r.dispatch({ type: "point", tool: "2D Pose", value: { x: 6, y: 4, yaw: 0 } });
  assert.equal(get().pose.x, 4.6);
  const goal = { x: 7.4, y: 4, yaw: -0.7 };
  r.dispatch({ type: "point", tool: "Nav Goal", value: goal });
  assert.ok(get().path.length > 1);
  for (let i = 0; i < 600; i++) {
    r.tick(0.05);
    const { map, pose } = get();
    assert.equal(
      map.data[
        Math.floor(pose.y / map.resolution) * map.width +
          Math.floor(pose.x / map.resolution)
      ],
      0,
    );
  }
  assert.deepEqual(get().pose, goal);
  assert.equal(get().goal, null);
});
test("default patrol pauses, resumes and completes all three waypoints", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  r.dispatch({ type: "mission", value: "Start" });
  advance(r, 20);
  r.dispatch({ type: "mission", value: "Pause" });
  const p = get().pose;
  assert.equal(get().mission.state, "Paused");
  advance(r);
  assert.deepEqual(get().pose, p);
  r.dispatch({ type: "mission", value: "Start" });
  advance(r, 1200);
  assert.equal(get().mission.state, "Complete");
  assert.equal(get().mission.index, 2);
});
test("waypoint deletion, looping, cancel and emergency interrupt never restart", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  r.dispatch({ type: "clear" });
  r.dispatch({
    type: "point",
    tool: "Waypoint",
    value: { x: 12, y: 8, yaw: 0 },
  });
  r.dispatch({ type: "loop", value: true });
  r.dispatch({ type: "mission", value: "Start" });
  advance(r, 50);
  assert.equal(get().mission.state, "Running");
  r.dispatch({ type: "mission", value: "Cancel" });
  assert.equal(get().goal, null);
  r.dispatch({ type: "mission", value: "Start" });
  r.dispatch({ type: "estop" });
  advance(r);
  assert.equal(get().mission.state, "Cancelled");
  assert.deepEqual(get().twist, zero);
  r.dispatch({ type: "request-release" });
  r.dispatch({ type: "release" });
  r.dispatch({ type: "delete", id: get().mission.points[0].id });
  assert.equal(get().mission.points.length, 0);
});
test("parameter validation, progress, completion, cancellation and emergency interruption", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot,
    run = () => r.dispatch({ type: "action", id: "scan", value: 90 });
  r.dispatch({ type: "action", id: "scan", value: 900 });
  assert.equal(get().action, null);
  run();
  advance(r, 20);
  assert.equal(get().action?.progress, 25);
  r.dispatch({ type: "cancel-action" });
  advance(r);
  assert.equal(get().action?.state, "Cancelled");
  run();
  advance(r);
  assert.equal(get().action?.state, "Complete");
  run();
  r.dispatch({ type: "estop" });
  advance(r);
  assert.equal(get().action?.state, "Cancelled");
});
test("remote stop sends zero immediately, requires acknowledgement and ignores stale socket events", () => {
  const sent: Command[] = [];
  let receive: Parameters<Transport["connect"]>[1] = () => {};
  const r = createMockAdapter(() => ({
    connect(_, cb) {
      receive = cb;
      cb({ mode: "Manual" });
    },
    close() {},
    send(c) {
      sent.push(c);
    },
  }));
  r.dispatch({
    type: "connect",
    protocol: "Custom WS",
    host: "ws://localhost",
  });
  r.dispatch(drive);
  r.dispatch({ type: "estop" });
  assert.deepEqual(
    sent.slice(-2).map((c) => c.type),
    ["estop", "zero"],
  );
  receive({ latched: false, mode: "Manual" });
  assert.equal(r.getSnapshot().mode, "Idle");
  r.dispatch({ type: "request-release" });
  r.dispatch({ type: "release" });
  assert.ok(r.getSnapshot().estop.latched);
  receive({ latched: false });
  assert.equal(r.getSnapshot().estop.latched, false);
  r.dispatch({ type: "connect", protocol: "Mock", host: "" });
  receive({ mode: "Nav" });
  assert.equal(r.getSnapshot().mode, "Idle");
});

import { profiles, workspaces, baseLocked } from "./manipulation";
const enable: Command = { type: "arm", id: "left", op: "enable" };
const hold: Command = {
  type: "arm",
  id: "left",
  op: "jog",
  value: { space: "Joint", axis: 0, sign: 1, frame: "Base", step: 0 },
};
test("preset selection trims workspaces, preserves latch and clears previous motion", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  assert.equal(get().hardware, "Mobile Dual-Arm");
  assert.deepEqual(workspaces(get().capabilities), ["Base", "Arms", "Mission"]);
  r.dispatch(drive);
  r.dispatch({ type: "preset", value: "Fixed 6-DOF Arm" });
  assert.deepEqual(workspaces(get().capabilities), ["Arms", "Mission"]);
  assert.equal(get().arms.length, 1);
  r.dispatch(drive);
  r.dispatch({ type: "mission", value: "Start" });
  assert.deepEqual(get().twist, zero);
  assert.equal(get().goal, null);
  r.dispatch({ type: "estop" });
  r.dispatch({ type: "preset", value: "Mobile Base Only" });
  assert.deepEqual(workspaces(get().capabilities), ["Base", "Mission"]);
  assert.equal(get().arms.length, 0);
  assert.ok(get().estop.latched);
  const left = profiles["Mobile Dual-Arm"].arms[0];
  const seven = createMockAdapter(undefined, {
    capabilities: {
      base: { enabled: true },
      arms: [
        {
          ...left,
          dof: 7,
          joints: [...left.joints, { name: "j7", home: 0, min: -5, max: 5 }],
        },
      ],
    },
  });
  seven.dispatch(enable);
  seven.dispatch({ ...hold, value: { ...hold.value, axis: 6, step: 1 } });
  assert.equal(seven.getSnapshot().arms[0].joints[6], 1);
});
test("disabled, hold release, joint boundaries, soft limits and fault recovery", () => {
  const r = createMockAdapter(),
    a = () => r.getSnapshot().arms[0];
  r.dispatch(hold);
  advance(r, 10);
  assert.equal(a().joints[0], 0);
  r.dispatch(enable);
  r.dispatch(hold);
  advance(r, 10);
  const angle = a().joints[0];
  assert.ok(angle > 0);
  r.dispatch({ type: "arm", id: "left", op: "stop" });
  advance(r);
  assert.equal(a().joints[0], angle);
  assert.equal(a().jog, null);
  r.dispatch(hold);
  advance(r, 260);
  assert.ok(a().joints[0] <= 170);
  assert.ok(a().fault);
  assert.ok(!a().enabled);
  r.dispatch(enable);
  assert.ok(!a().enabled);
  r.dispatch({ type: "arm", id: "left", op: "clear-fault" });
  assert.equal(a().fault, null);
  r.dispatch(enable);
  assert.ok(a().enabled);
});
test("interlock rejects jogging during driving or navigation and blocks drive / patrol during force control", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  r.dispatch(enable);
  r.dispatch(drive);
  r.dispatch(hold);
  assert.equal(get().arms[0].jog, null);
  r.dispatch({ type: "zero" });
  r.dispatch({ type: "mission", value: "Start" });
  r.dispatch(hold);
  assert.equal(get().arms[0].jog, null);
  r.dispatch({ type: "mission", value: "Cancel" });
  r.dispatch({ type: "mode", value: "Manual" });
  r.dispatch(hold);
  r.dispatch(drive);
  assert.deepEqual(get().twist, zero);
  r.dispatch({ type: "arm", id: "left", op: "stop" });
  r.dispatch({ type: "arm", id: "right", op: "enable" });
  r.dispatch({ type: "arm", id: "right", op: "active", value: true });
  r.dispatch(drive);
  r.dispatch({ type: "mission", value: "Start" });
  advance(r, 5);
  assert.ok(get().arms[1].force > 0);
  assert.deepEqual(get().twist, zero);
  assert.equal(get().goal, null);
});
test("global E-stop locks both arms immediately and never resumes after confirmed release", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  for (const id of ["left", "right"]) {
    r.dispatch({ ...enable, id });
    r.dispatch({ ...hold, id });
  }
  advance(r, 4);
  assert.ok(get().arms.every((a) => a.jog));
  const snapshot = get().arms.map((a) => a.joints);
  r.dispatch({ type: "estop" });
  assert.ok(
    get().arms.every((a) => !a.enabled && !a.jog && !a.active && !a.move),
  );
  assert.deepEqual(get().twist, zero);
  r.dispatch(enable);
  r.dispatch(hold);
  r.dispatch({ type: "sequence", value: "Start" });
  r.dispatch({ type: "request-release" });
  r.dispatch({ type: "release" });
  advance(r);
  assert.deepEqual(
    get().arms.map((a) => a.joints),
    snapshot,
  );
  assert.ok(get().arms.every((a) => !a.enabled));
});
test("sequence pauses during navigation, resumes through both arms, cancels or latches at any step", () => {
  for (const end of ["complete", "estop", "cancel"]) {
    const r = createMockAdapter(),
      get = r.getSnapshot;
    r.dispatch({ type: "sequence", value: "Start" });
    advance(r, 12);
    assert.ok(get().goal);
    r.dispatch({ type: "sequence", value: "Pause" });
    const p = get().pose;
    advance(r, 50);
    assert.deepEqual(get().pose, p);
    r.dispatch({ type: "sequence", value: "Start" });
    for (let i = 0; i < 400 && get().sequence.index < 3; i++) r.tick(0.05);
    advance(r, 10);
    assert.equal(get().sequence.index, 3);
    assert.ok(get().arms[1].active);
    assert.ok(baseLocked(get()));
    if (end === "estop") r.dispatch({ type: "estop" });
    if (end === "cancel") r.dispatch({ type: "sequence", value: "Cancel" });
    advance(r, 200);
    assert.equal(
      get().sequence.state,
      end === "complete" ? "Complete" : "Cancelled",
    );
    assert.ok(get().arms.every((a) => !a.enabled && !a.active));
  }
});
test("per-arm teaching and both replay modes, tool-frame step, source filter", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  r.dispatch(enable);
  for (const op of ["MoveJ", "MoveL"] as const) {
    r.dispatch({ type: "arm", op: "record", id: "left" });
    const from = get().arms[0].tcp;
    r.dispatch({
      ...hold,
      value: { ...hold.value, space: "Cartesian", frame: "Tool", step: 5 },
    });
    assert.notEqual(get().arms[0].tcp[2], from[2]);
    r.dispatch({ type: "arm", id: "left", op, value: 1 });
    advance(r, 25);
    assert.deepEqual(get().arms[0].tcp, from);
    r.dispatch({ type: "arm", id: "left", op: "delete", value: 1 });
  }
  assert.equal(get().arms[1].poses.length, 0);
  r.dispatch({ type: "ui", value: { source: "ARMS" } });
  assert.ok(
    r.filteredLogs().length > 0 &&
      r.filteredLogs().every((l) => l.subsystem === "ARMS"),
  );
});

test("remote interlock spans command / feedback gap and rejects stale motion during E-stop", () => {
  const sent: Command[] = [];
  let receive: Parameters<Transport["connect"]>[1] = () => {};
  const r = createMockAdapter(() => ({
    connect(_, cb) {
      receive = cb;
    },
    close() {},
    send(c) {
      sent.push(c);
    },
  }));
  const { capabilities, arms } = r.getSnapshot();
  const feedback = arms.map((a) => ({ ...a, enabled: true }));
  r.dispatch({
    type: "connect",
    protocol: "Custom WS",
    host: "ws://localhost",
  });
  receive({ capabilities, arms: feedback, mode: "Manual" });
  r.dispatch({ type: "arm", op: "active", value: true, id: "right" });
  r.dispatch(drive);
  assert.deepEqual(
    sent.map((c) => c.type),
    ["arm"],
  );
  receive({ arms: feedback });
  r.dispatch({ type: "mission", value: "Start" });
  r.dispatch(hold);
  assert.deepEqual(
    sent.map((c) => c.type),
    ["arm", "mission"],
  );
  receive({
    mission: { state: "Cancelled", points: [], loop: false, index: 0 },
  });
  receive({ jointFrame: { left_joint_1: { angle: 28, torque: 3.5 } } });
  assert.equal(r.getSnapshot().arms[0].joints[0], 28);
  r.dispatch(hold);
  assert.equal(sent.at(-1)?.type, "arm");
  r.dispatch({ type: "estop" });
  receive({ arms: feedback, mode: "Manual", latched: false });
  assert.ok(r.getSnapshot().arms.every((a) => !a.enabled));
  assert.equal(r.getSnapshot().mode, "Idle");
});
