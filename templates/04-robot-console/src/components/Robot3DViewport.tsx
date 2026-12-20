import { memo, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Orbit, RotateCcw, Route, Radius } from "lucide-react";
import { currentPack } from "@/services/console";
import { studio } from "./studio";
import { adapter, dispatch } from "@/services/adapter";
import type { RobotCapabilities } from "@/services/contracts";
import { Button } from "./ui/button";
import { createRobot, disposeGraph, pickedJoint } from "./robot-model";

const shots = {
  Iso: [2.25, -0.76, 1.05],
  Front: [1, 0, 0],
  Side: [0, -1, 0],
  Top: [0.00001, 0, 1],
} as const;
type Shot = keyof typeof shots;
function openScene(
  canvas: HTMLCanvasElement,
  cap: RobotCapabilities,
  onLost: () => void,
) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 5, 34000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !matchMedia("(prefers-reduced-motion: reduce)")
    .matches;
  controls.dampingFactor = 0.13;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minZoom = 0.24;
  controls.maxZoom = 10;
  controls.screenSpacePanning = true;
  const robot = createRobot(cap);
  scene.add(robot.root);
  const hemi = new THREE.HemisphereLight(0xf3f6ff, 0xa8acb8, 1.55);
  const key = new THREE.DirectionalLight(0xfff9f0, 2.2);
  key.position.set(2100, -2800, 4700);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -2100,
    right: 2100,
    top: 2100,
    bottom: -2100,
    near: 100,
    far: 9800,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 2.8;
  key.shadow.bias = -0.00016;
  key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(0xd4e4ff, 1.9);
  rim.position.set(-2300, 2400, 2500);
  scene.add(hemi, key, rim);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36000, 36000),
    new THREE.ShadowMaterial({ opacity: 0.32 }),
  );
  floor.receiveShadow = true;
  scene.add(floor);
  const setup = studio(scene, renderer, cap);
  controls.autoRotateSpeed = 0.48;
  const dirty = () => {
    needsFrame = true;
  };
  let needsFrame = true,
    frame = 0,
    disposed = false,
    showTrail = false;
  let palette = "",
    accent = "",
    previous = adapter.getSnapshot();
  robot.update(previous, "#3b82f6", false);
  const bounds = new THREE.Box3().setFromObject(robot.root, true);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const extent = Math.max(
      1,
      size.z + Math.max(size.x, size.y) * 0.36,
      Math.hypot(size.x, size.y) / aspect,
    );
    // Reserve space under the camera inset when the console stacks vertically.
    const narrow = w < 640 && h > 280;
    const hh = Math.max(
      extent * (cap.arms.length > 1 ? 0.484 : 0.53),
      narrow ? (size.z + Math.max(size.x, size.y) * 0.36) * 0.7 : 0,
    );
    const shift = narrow ? hh * 0.23 : 0;
    Object.assign(camera, {
      left: -hh * aspect,
      right: hh * aspect,
      top: hh + shift,
      bottom: -hh + shift,
    });
    camera.updateProjectionMatrix();
    dirty();
  }
  function go(next: Shot) {
    const damping = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.target.copy(center);
    camera.position
      .fromArray(
        next === "Iso" && cap.arms.length < 2
          ? [1.25, -1.85, 1.04]
          : shots[next],
      )
      .normalize()
      .multiplyScalar(5400)
      .add(center);
    camera.zoom =
      next === "Top"
        ? Math.min(
            1,
            (camera.top - camera.bottom) / (Math.max(size.x, size.y) * 1.2),
          )
        : 1;
    camera.updateProjectionMatrix();
    controls.update();
    controls.enableDamping = damping;
    dirty();
  }
  function keyboard(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const step = ((camera.top - camera.bottom) * 0.06) / camera.zoom;
    const delta = new THREE.Vector3();
    if (e.key === "+" || e.key === "=")
      camera.zoom = Math.min(controls.maxZoom, camera.zoom * 1.15);
    else if (e.key === "-")
      camera.zoom = Math.max(controls.minZoom, camera.zoom / 1.15);
    else if (e.key === "Home") go("Iso");
    else if (e.key.startsWith("Arrow")) {
      const x = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft"),
        y = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown");
      if (e.shiftKey) {
        delta.set(step * x, step * y, 0).applyQuaternion(camera.quaternion);
        controls.target.add(delta);
        camera.position.add(delta);
      } else {
        delta
          .subVectors(camera.position, controls.target)
          .applyAxisAngle(camera.up, x * 0.12);
        const axis = new THREE.Vector3()
          .crossVectors(camera.up, delta)
          .normalize();
        delta.applyAxisAngle(axis, -y * 0.1);
        if (delta.z >= 0) camera.position.copy(controls.target).add(delta);
      }
    } else return;
    e.preventDefault();
    camera.updateProjectionMatrix();
    dirty();
  }
  let revision = previous.ui.view.revision;
  let last = performance.now();
  function draw() {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    if (disposed) return;
    const s = adapter.getSnapshot();
    if (s.capabilities !== cap) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const pack = currentPack(s);
    controls.autoRotate = s.ui.orbit;
    controls.update(Math.min(0.08, dt));
    if (s.ui.view.revision !== revision) {
      revision = s.ui.view.revision;
      go(s.ui.view.angle);
    }
    const colors = pack + (s.ui.previewAccent ?? s.accent);
    if (colors !== palette) {
      palette = colors;
      accent = adapter.accentPresets.find(
        (p) => p.value === (s.ui.previewAccent ?? s.accent),
      )![s.theme];
      setup.set(pack);
      robot.style(pack);
      floor.material.opacity =
        pack === "atelier" ? 0.16 : pack === "instrument" ? 0.36 : 0.6;
      hemi.intensity = pack === "atelier" ? 1.25 : 0.85;
      key.intensity = pack === "atelier" ? 1.65 : 2.15;
      rim.intensity = pack === "obsidian" ? 3.25 : 1.35;
      key.shadow.radius = pack === "instrument" ? 2 : 7;
      dirty();
    }
    setup.shell.visible = pack === "instrument" && s.ui.envelope;
    if (
      previous.ui.inspect !== s.ui.inspect ||
      previous.ui.pinned !== s.ui.pinned ||
      previous.ui.envelope !== s.ui.envelope ||
      needsFrame ||
      previous.selected !== s.selected ||
      s.arms.some((a, i) => {
        const old = previous.arms[i];
        return (
          a.joints !== old.joints ||
          a.opening !== old.opening ||
          a.force !== old.force
        );
      })
    ) {
      previous = s;
      robot.update(s, accent, showTrail);
      renderer.render(scene, camera);
      needsFrame = false;
    }
    frame = requestAnimationFrame(draw);
  }
  const ray = new THREE.Raycaster(),
    uv = new THREE.Vector2();
  let start: { x: number; y: number } | null = null;
  function inspect(e: PointerEvent, pin = false) {
    const s = adapter.getSnapshot();
    if (
      s.ui.feed ||
      s.ui.commands ||
      s.ui.showcase ||
      e.buttons ||
      !s.arms.length
    )
      return;
    const rect = canvas.getBoundingClientRect();
    uv.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    );
    ray.setFromCamera(uv, camera);
    const hit = pickedJoint(
      ray.intersectObjects(robot.targets, false)[0]?.object,
    );
    if (
      pin ||
      s.ui.inspect?.index !== hit?.index ||
      s.ui.inspect?.id !== hit?.id
    )
      dispatch({ type: "inspect", value: hit, pin });
  }
  function hover(e: PointerEvent) {
    if (!start && e.pointerType === "mouse") inspect(e);
  }
  function begin(e: PointerEvent) {
    if (e.button === 0) start = { x: e.clientX, y: e.clientY };
  }
  function end(e: PointerEvent) {
    if (start && Math.hypot(start.x - e.clientX, start.y - e.clientY) < 4)
      inspect(e, true);
    start = null;
  }
  function leave() {
    start = null;
    dispatch({ type: "inspect", value: null });
  }
  canvas.addEventListener("pointermove", hover);
  canvas.addEventListener("pointerdown", begin);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointercancel", leave);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  controls.addEventListener("change", dirty);
  canvas.addEventListener("keydown", keyboard);
  canvas.addEventListener("webglcontextlost", onLost);
  resize();
  go(previous.ui.view.angle);
  draw();
  return {
    go,
    trail(value: boolean) {
      showTrail = value;
      dirty();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("keydown", keyboard);
      resizeObserver.disconnect();
      controls.removeEventListener("change", dirty);
      canvas.removeEventListener("pointermove", hover);
      canvas.removeEventListener("pointerdown", begin);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointercancel", leave);
      setup.dispose();
      controls.dispose();
      key.shadow.dispose();
      disposeGraph(scene);
      renderer.dispose();
      queueMicrotask(() => {
        if (!canvas.isConnected && !gl.isContextLost())
          renderer.forceContextLoss();
      });
    },
  };
}
type Props = {
  cap: RobotCapabilities;
  inset: boolean;
  instrument: boolean;
  orbit: boolean;
  envelope: boolean;
  showcase: boolean;
  onUnavailable: () => void;
};
export default memo(function Robot3DViewport({
  cap,
  inset,
  instrument,
  orbit,
  envelope,
  showcase,
  onUnavailable,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef<ReturnType<typeof openScene>>(null);
  const [trail, toggle] = useState(false);
  useEffect(() => {
    try {
      const scene = openScene(canvas.current!, cap, onUnavailable);
      current.current = scene;
      if (!scene) {
        onUnavailable();
        return;
      }
      return () => {
        scene.dispose();
        current.current = null;
      };
    } catch {
      onUnavailable();
    }
  }, [cap, onUnavailable]);
  useEffect(() => {
    current.current?.trail(trail);
  }, [cap, trail]);
  return (
    <>
      <canvas
        ref={canvas}
        tabIndex={inset ? -1 : 0}
        role="img"
        aria-label="3D robot model. Arrow keys rotate, Shift and arrows pan, plus and minus zoom, Home resets."
        className="block size-full touch-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      />
      {!inset && (
        <div className="viewport-tools camera-tools absolute bottom-3 left-3 flex items-center gap-0.5 rounded-lg border bg-card p-1 text-card-foreground shadow-sm">
          {(Object.keys(shots) as Shot[]).map((v) => (
            <Button
              key={v}
              variant="ghost"
              className="px-2 text-xs"
              size="sm"
              onClick={() => dispatch({ type: "view", value: v })}
            >
              {v}
            </Button>
          ))}
          <Button
            title="Reset"
            aria-label="Reset"
            variant="ghost"
            size="icon-sm"
            onClick={() => dispatch({ type: "view", value: "Iso" })}
          >
            <RotateCcw />
          </Button>
          <Button
            variant={orbit ? "secondary" : "ghost"}
            size="icon-sm"
            aria-label="Auto-Orbit"
            title="Auto-Orbit"
            aria-pressed={orbit}
            onClick={() => dispatch({ type: "orbit" })}
          >
            <Orbit />
          </Button>
          {instrument && !showcase && !!cap.arms.length && (
            <Button
              variant={envelope ? "secondary" : "ghost"}
              size="icon-sm"
              aria-pressed={envelope}
              title="Workspace envelope"
              aria-label="Workspace envelope"
              onClick={() =>
                dispatch({ type: "ui", value: { envelope: !envelope } })
              }
            >
              <Radius />
            </Button>
          )}
          {!showcase && !!cap.arms.length && (
            <Button
              title="Tool trajectory"
              aria-label="Tool trajectory"
              aria-pressed={trail}
              variant={trail ? "secondary" : "ghost"}
              size="icon-sm"
              onClick={() => toggle((v) => !v)}
            >
              <Route />
            </Button>
          )}
        </div>
      )}
    </>
  );
});
