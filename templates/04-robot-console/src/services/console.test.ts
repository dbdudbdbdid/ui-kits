import test from "node:test";
import assert from "node:assert/strict";
import { createMockAdapter } from "./mockAdapter";
import { currentPack, packKeys, palette, shortcuts } from "./console";
import {
  createRobot,
  disposeGraph,
  pickedJoint,
} from "../components/robot-model";
import { Vector3, Raycaster } from "three";
import { feedback } from "./feedback";
import type { ThemePack } from "./contracts";
test("pack previews roll back, save independently of the accent and survive a restart", () => {
  const saved = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => saved.get(k),
      setItem: (k: string, v: string) => saved.set(k, v),
    },
  });
  try {
    const r = createMockAdapter(),
      s = r.getSnapshot;
    assert.equal(s().pack, "obsidian");
    assert.equal(s().accent, "cobalt");
    r.dispatch({ type: "accent", value: "signal" });
    for (const value of packKeys) {
      r.dispatch({ type: "preview-pack", value });
      assert.equal(currentPack(s()), value);
      assert.equal(s().theme, value === "atelier" ? "light" : "dark");
      assert.equal(s().pack, "obsidian");
    }
    r.dispatch({ type: "preview-pack", value: null });
    assert.equal(s().theme, "dark");
    r.dispatch({ type: "pack", value: "atelier" });
    const reloaded = createMockAdapter().getSnapshot();
    assert.equal(reloaded.pack, "atelier");
    assert.equal(reloaded.theme, "light");
    assert.equal(reloaded.accent, "signal");
    r.dispatch({ type: "pack", value: "unknown" as ThemePack });
    assert.equal(s().pack, "atelier");
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
test("raycaster resolves the nearest joint and row inspection changes its ring without motion", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  const model = createRobot(get().capabilities);
  try {
    model.update(get(), "#3b82f6", false);
    model.root.updateMatrixWorld(true);
    const joint = model.arms[1].joints[2],
      target = joint.getWorldPosition(new Vector3());
    const ray = new Raycaster(
      target.add(new Vector3(0, 0, 500)),
      new Vector3(0, 0, -1),
    );
    const focus = pickedJoint(
      ray.intersectObjects(model.targets, false)[0]?.object,
    );
    assert.deepEqual(focus, { id: "right", index: 2 });
    const before = get().arms;
    r.dispatch({ type: "inspect", value: focus, pin: true });
    assert.equal(get().selected, "right");
    assert.equal(get().ui.joint, 2);
    model.update(get(), "#3b82f6", false);
    assert.notEqual(
      model.arms[1].rings[2].color.getHex(),
      model.arms[1].rings[1].color.getHex(),
    );
    r.dispatch({ type: "inspect", value: null });
    assert.deepEqual(get().ui.pinned, focus);
    r.dispatch({ type: "inspect", value: { id: "right", index: 9 } });
    assert.equal(get().ui.inspect, null);
    assert.equal(get().arms, before);
    r.dispatch({ type: "preset", value: "Mobile Base Only" });
    assert.equal(get().ui.pinned, null);
  } finally {
    disposeGraph(model.root);
  }
});
test("commands respect capability, arm enable, fault and global E-Stop gates", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  const item = (label: string) =>
    palette(get(), r.hardware).find((e) => e.label === label)!;
  assert.ok(item("Home").disabled && item("Clear Fault").disabled);
  r.dispatch(item("Arms").command);
  r.dispatch({ type: "arm", id: "left", op: "enable" });
  assert.ok(!item("Stow").disabled);
  r.dispatch(item("Stow").command);
  assert.equal(get().arms[0].move?.kind, "Stow");
  for (let i = 0; i < 50; i++) r.tick(0.05);
  assert.equal(get().arms[0].joints[2], 104);
  r.dispatch(item("Home").command);
  assert.equal(get().arms[0].move?.kind, "Home");
  r.dispatch({ type: "estop" });
  assert.ok(item("Home").disabled);
  r.dispatch(item("Stow").command);
  assert.equal(get().arms[0].move, null);
  r.dispatch(item("Mobile Base Only").command);
  assert.equal(item("Arms"), undefined);
  assert.equal(item("Home"), undefined);
  r.dispatch(item("Start Auto-Orbit").command);
  assert.ok(get().ui.orbit && !get().ui.mapView);
  r.dispatch(item("Side").command);
  assert.ok(!get().ui.orbit);
  assert.equal(get().ui.view.angle, "Side");
  r.dispatch(item("Atelier").command);
  assert.equal(get().pack, "atelier");
});
test("keyboard shortcuts ignore editing, modal focus, repeat and composition, with Escape reserved", () => {
  const key = {
    key: "f",
    altKey: false,
    metaKey: false,
    ctrlKey: false,
    repeat: false,
    isComposing: false,
    shiftKey: false,
  };
  assert.equal(shortcuts(key, false, false), "showcase");
  assert.equal(shortcuts(key, true, false), undefined);
  assert.equal(shortcuts(key, false, true), undefined);
  assert.equal(shortcuts({ ...key, repeat: true }, false, false), undefined);
  assert.equal(
    shortcuts({ ...key, isComposing: true }, false, false),
    undefined,
  );
  for (const mod of ["metaKey", "ctrlKey"])
    assert.equal(
      shortcuts({ ...key, key: "k", [mod]: true }, false, false),
      "commands",
    );
  assert.equal(shortcuts({ ...key, key: "Escape" }, true, true), "estop");
});
test("Showcase stops held motion, blocks driving, keeps E-Stop and restores the chosen workspace", () => {
  const r = createMockAdapter(),
    get = r.getSnapshot;
  const drive = { type: "drive", value: { x: 1, y: 0, z: 0 } } as const;
  r.dispatch(drive);
  assert.ok(get().twist.x > 0);
  r.dispatch({ type: "showcase" });
  r.dispatch(drive);
  assert.equal(get().twist.x, 0);
  assert.ok(get().ui.showcase);
  r.dispatch({ type: "showcase" });
  r.dispatch({ type: "workspace", value: "Arms" });
  r.dispatch({ type: "arm", id: "left", op: "enable" });
  r.dispatch({
    type: "arm",
    id: "left",
    op: "jog",
    value: { space: "Joint", axis: 1, sign: 1, step: 0, frame: "Base" },
  });
  r.dispatch({ type: "inspect", value: { id: "right", index: 0 } });
  assert.equal(get().selected, "left");
  r.dispatch({ type: "commands", value: true });
  assert.equal(get().arms[0].jog, null);
  r.dispatch({ type: "showcase" });
  assert.ok(!get().ui.commands);
  r.dispatch({ type: "estop" });
  r.dispatch({ type: "showcase" });
  assert.ok(get().estop.latched);
  assert.equal(get().workspace, "Arms");
});
test("feedback starts muted and unsupported audio is non-blocking", () => {
  const r = createMockAdapter();
  assert.equal(r.getSnapshot().ui.sound, false);
  const f = feedback();
  assert.equal(f.open(), false);
  f.play("step");
  f.close();
});
