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
