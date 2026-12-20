import { currentPack } from "@/services/console";
const mapColors = {
  obsidian: {
    paper: "#06070a",
    floor: "#141820",
    hatch: "#46505f",
    wall: "#404857",
    edge: "#94a1b2",
    ink: "#a3adbd",
    fine: "#afc5fa11",
    major: "#a5beeb26",
    ring: "#a4b8d332",
    scan: "#54d3df",
  },
  atelier: {
    paper: "#f2f1ec",
    floor: "#fcfbf8",
    hatch: "#d7d5cc",
    wall: "#cac9c1",
    edge: "#525958",
    ink: "#585d59",
    fine: "#605b4816",
    major: "#68604f34",
    ring: "#776f5f52",
    scan: "#027c83",
  },
  instrument: {
    paper: "#0a0d10",
    floor: "#0d161c",
    hatch: "#2e4148",
    wall: "#203038",
    edge: "#9ab9c6",
    ink: "#98b4bf",
    fine: "#83c0d51c",
    major: "#9ad8ec38",
    ring: "#a2d4e452",
    scan: "#85e5e8",
  },
};
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Hand,
  LocateFixed,
  MapPin,
  Minus,
  MousePointer2,
  Plus,
  RotateCcw,
  Route,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Popover, PopoverTrigger, PopoverContent } from "./ui/popover";
import { Keyboard } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { dispatch } from "@/services/adapter";
import type {
  MapTool,
  Pose2D,
  Snapshot,
  VideoStream,
} from "@/services/contracts";
type C = CanvasRenderingContext2D;
type Point = { x: number; y: number };
type View = { zoom: number; dx: number; dy: number };
const origin = { zoom: 1, dx: 0, dy: 0 };
const tau = Math.PI * 2;
const degree = (yaw: number) =>
  Math.round((Math.atan2(Math.sin(yaw), Math.cos(yaw)) * 180) / Math.PI) + "°";
export const coords = (p: Pose2D) =>
  p.x.toFixed(2) + ", " + p.y.toFixed(2) + " m  ·  " + degree(p.yaw);
function surface(el: HTMLCanvasElement) {
  const w = el.clientWidth,
    h = el.clientHeight,
    r = window.devicePixelRatio || 1;
  if (!w || !h) return;
  if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) {
    el.width = Math.round(w * r);
    el.height = Math.round(h * r);
  }
  const c = el.getContext("2d")!;
  c.setTransform(r, 0, 0, r, 0, 0);
  return { c, w, h };
}
function line(c: C, a: Point, b: Point, color: string, width = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.lineTo(b.x, b.y);
  c.stroke();
}
function circle(
  c: C,
  x: number,
  y: number,
  r: number,
  color: string,
  fill = false,
  width = 1,
) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.lineWidth = width;
  if (fill) {
    c.fillStyle = color;
    c.fill();
  } else {
    c.strokeStyle = color;
    c.stroke();
  }
}
function projection(s: Snapshot, w: number, h: number, v: View) {
  const m = s.map,
    wide = w > 700,
    scale =
      Math.max(
        1,
        Math.min(
          (w - 24) / (m.width * m.resolution || 1),
          (h - (wide ? 76 : 40)) / (m.height * m.resolution || 1),
        ),
      ) * v.zoom;
  const cx = w / 2 + v.dx,
    cy = h / 2 + v.dy + (wide ? 12 : h < 300 ? 0 : Math.min(86, h * 0.19)),
    a = Math.cos(m.origin.yaw),
    b = Math.sin(m.origin.yaw);
  const local = (x: number, y: number) => ({
    x: cx + (x - (m.width * m.resolution) / 2) * scale,
    y: cy - (y - (m.height * m.resolution) / 2) * scale,
  });
  function project(p: Point) {
    const x = p.x - m.origin.x,
      y = p.y - m.origin.y;
    return local(a * x + b * y, -b * x + a * y);
  }
  function world(p: Point) {
    const x = (p.x - cx) / scale + (m.width * m.resolution) / 2,
      y = (cy - p.y) / scale + (m.height * m.resolution) / 2;
    return {
      x: m.origin.x + x * a - y * b,
      y: m.origin.y + x * b + y * a,
      yaw: 0,
    };
  }
  return { scale, local, project, world };
}
function mapImage(s: Snapshot) {
  const p = mapColors[currentPack(s)];
  const m = s.map,
    el = document.createElement("canvas");
  el.width = m.width * 4;
  el.height = m.height * 4;
  const c = el.getContext("2d")!;
  for (let y = 0; y < m.height; y++)
    for (let x = 0; x < m.width; x++) {
      const i = y * m.width + x,
        value = m.data[i],
        px = x * 4,
        py = (m.height - 1 - y) * 4;
      if (value < 0) continue;
      if (value < 50) {
        c.fillStyle = p.floor;
        c.fillRect(px, py, 4, 4);
        continue;
      }
      c.fillStyle = (x + y) % 4 === 0 ? p.hatch : p.wall;
      c.fillRect(px, py, 4, 4);
      c.fillStyle = p.edge;
      if (m.data[i - 1] !== value) c.fillRect(px, py, 1, 4);
      if (m.data[i + 1] !== value) c.fillRect(px + 3, py, 1, 4);
      if (m.data[i + m.width] !== value) c.fillRect(px, py, 4, 1);
      if (m.data[i - m.width] !== value) c.fillRect(px, py + 3, 4, 1);
    }
  return el;
}
function paintMap(
  el: HTMLCanvasElement,
  s: Snapshot,
  v: View,
  cache: HTMLCanvasElement,
  drag?: { from: Point; to: Point },
) {
  const g = surface(el);
  if (!g) return;
  const { c, w, h } = g,
    { map: m } = s;
  c.textAlign = "left";
  const pack = currentPack(s),
    tone = mapColors[pack];
  c.fillStyle = tone.paper;
  c.fillRect(0, 0, w, h);
  if (!m.width) {
    c.fillStyle = "#d4d4d8";
    c.textAlign = "center";
    c.fillText("Waiting for occupancy grid", w / 2, h / 2);
    return;
  }
  const { scale: k, project: P, local } = projection(s, w, h, v);
  const color = getComputedStyle(el).getPropertyValue("--plot-primary").trim(),
    base = local(0, 0),
    rw = m.width * m.resolution * k,
    rh = m.height * m.resolution * k;
  c.imageSmoothingEnabled = false;
  c.drawImage(cache, base.x, base.y - rh, rw, rh);
  c.font = '10px "JetBrains Mono"';
  c.textAlign = "center";
  const step = k < 14 ? 5 : k > 90 ? 0.5 : 1;
  for (
    let i = Math.ceil(-base.x / k / step);
    i <= (w - base.x) / k / step;
    i++
  ) {
    const x = base.x + i * step * k,
      major = i % 5 === 0;
    line(c, { x, y: 0 }, { x, y: h }, major ? tone.major : tone.fine);
    if (major) {
      c.fillStyle = tone.ink;
      c.fillText(String(i * step), x, h - 11);
    }
  }
  for (
    let i = Math.ceil((base.y - h) / k / step);
    i <= base.y / k / step;
    i++
  ) {
    const y = base.y - i * step * k,
      major = i % 5 === 0;
    line(c, { x: 0, y }, { x: w, y }, major ? tone.major : tone.fine);
    if (major) {
      c.fillStyle = tone.ink;
      c.fillText(String(i * step), 15, y + 3);
    }
  }
  const robot = P(s.pose);
  if (s.protocol === "Mock" && k > 21) {
    c.font = '11px "JetBrains Mono"';
    c.fillStyle = tone.ink;
    for (const [x, y, label] of [
      [6, 14.12, "STORAGE  A"],
      [6, 1.87, "STORAGE  B"],
      [19.7, 1.87, "STORAGE  C"],
      [26.5, 4.46, "BAY  02"],
    ] as const) {
      const p = local(x, y);
      c.fillText(label, p.x, p.y);
    }
  }
  for (const d of [2, 4, 6]) {
    c.setLineDash([3, 5]);
    circle(c, robot.x, robot.y, d * k, tone.ring);
    c.setLineDash([]);
  }
  if (pack === "instrument") {
    for (let j = 0; j < 120; j++) {
      const a = (j * Math.PI) / 60,
        r = 4 * k;
      const point = (d: number) => ({
        x: robot.x + Math.cos(a) * d,
        y: robot.y + Math.sin(a) * d,
      });
      line(c, point(r), point(r + (j % 5 ? 3 : 9)), tone.ink);
    }
    for (let x = 0; x < w; x += 10)
      line(c, { x, y: 0 }, { x, y: x % 50 ? 4 : 9 }, tone.ink);
  }
  c.fillStyle = tone.scan;
  for (const dot of s.scan.points) {
    const { x, y } = P(dot);
    c.fillRect(x - 1, y - 1, 2, 2);
  }
  const preview = s.mission.points.slice(
    s.mission.state === "Running" || s.mission.state === "Paused"
      ? s.mission.index
      : 0,
  );
  c.setLineDash([6, 5]);
  let last = robot;
  for (const wp of preview) {
    line(c, last, P(wp), color, 1.7);
    last = P(wp);
  }
  c.setLineDash([]);
  last = robot;
  for (const pt of s.path) {
    line(c, last, P(pt), color, 3);
    last = P(pt);
  }
  if (s.goal) {
    const p = P(s.goal);
    circle(c, p.x, p.y, 15, color, false, 2);
    line(
      c,
      p,
      {
        x: p.x + 24 * Math.cos(s.goal.yaw - m.origin.yaw),
        y: p.y - 24 * Math.sin(s.goal.yaw - m.origin.yaw),
      },
      color,
      3,
    );
  }
  s.mission.points.forEach((pt, i) => {
    const p = P(pt);
    circle(c, p.x, p.y, 11, "#10141b", true);
    circle(c, p.x, p.y, 11, color, false, 2);
    c.fillStyle = "#fff";
    c.font = '11px "JetBrains Mono"';
    c.fillText(String(i + 1), p.x, p.y + 4);
  });
  c.save();
  c.translate(robot.x, robot.y);
  c.rotate(m.origin.yaw - s.pose.yaw);
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, Math.max(48, k * 1.8), -0.48, 0.48);
  c.closePath();
  c.fillStyle = color;
  c.globalAlpha = 0.19;
  c.fill();
  c.globalAlpha = 1;
  circle(c, 0, 0, 22, color, false, 1.5);
  c.fillStyle = "#12161c";
  c.strokeStyle = "#e4e4e7";
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(-15, -12, 30, 24, 5);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(12, 0);
  c.lineTo(-7, -8);
  c.lineTo(-3, 0);
  c.lineTo(-7, 8);
  c.closePath();
  c.fillStyle = "#f4f4f5";
  c.fill();
  c.restore();
  if (drag) {
    line(c, drag.from, drag.to, tone.ink, 2);
    circle(c, drag.from.x, drag.from.y, 6, tone.ink);
    const a = Math.atan2(drag.to.y - drag.from.y, drag.to.x - drag.from.x);
    for (const offset of [-0.5, 0.5])
      line(
        c,
        drag.to,
        {
          x: drag.to.x - 12 * Math.cos(a + offset),
          y: drag.to.y - 12 * Math.sin(a + offset),
        },
        tone.ink,
        2,
      );
  }
  const meters = k < 28 ? 5 : k > 90 ? 0.5 : 2;
  if (w > 400) {
    c.fillStyle = tone.ink;
    c.fillRect(28, h - 38, k * meters, 2);
    c.fillText(meters + " m", 28 + (k * meters) / 2, h - 45);
  }
}
function camera(el: HTMLCanvasElement, s: Snapshot, now: number) {
  const g = surface(el);
  if (!g) return;
  const { c, w, h } = g,
    depth = s.ui.stream === "Depth",
    overlay = s.ui.stream === "YOLO Overlay";
  const sc = Math.max(w / 640, h / 360);
  c.textAlign = "left";
  c.translate((w - 640 * sc) / 2, (h - 360 * sc) / 2);
  c.scale(sc, sc);
  c.fillStyle = depth ? "#153444" : "#838990";
  c.fillRect(0, 0, 640, 360);
  const center = 314 + Math.sin(s.pose.yaw) * 40 + Math.sin(now / 2100) * 4;
  const point = (x: number, y: number, z: number) => ({
    x: center + x / z,
    y: 157 + y / z,
  });
  function poly(color: string, ...p: Point[]) {
    c.fillStyle = color;
    c.beginPath();
    p.forEach((a) => c.lineTo(a.x, a.y));
    c.closePath();
    c.fill();
  }
  poly(
    depth ? "#267589" : "#a5aaae",
    { x: 0, y: 0 },
    { x: 640, y: 0 },
    { x: center, y: 157 },
  );
  for (let i = -7; i <= 7; i++)
    line(c, point(70 * i, -190, 1), point(70 * i, -190, 10), "#454f5a", 4);
  for (const side of [-1, 1]) {
    const x = side * 230;
    for (let i = 13; i > 0; i--) {
      const z = i - 0.36 + (s.pose.x % 1) * 0.25,
        n = z + 1;
      const panel = (y: number, top: number, col: string) =>
        poly(
          col,
          point(x, y, z),
          point(x, y, n),
          point(x, top, n),
          point(x, top, z),
        );
      panel(-190, 140, depth ? "#0b4a5e" : "#384656");
      for (let y = -175; y < 130; y += 78) {
        panel(
          y,
          y + 67,
          depth ? "#298b97" : i % 3 === 0 ? "#978676" : "#837365",
        );
        panel(y + 14, y + 30, depth ? "#5cbbc3" : "#c5b8a7");
        panel(y + 67, y + 75, depth ? "#57adbc" : "#b67544");
      }
      line(
        c,
        point(x, -196, z),
        point(x, 140, z),
        depth ? "#72d3df" : "#34465a",
        12 / z,
      );
      line(c, point(x, 141, z), point(x, 141, n), "#363e43", 6 / z);
      line(
        c,
        point(155 * side, 141, z),
        point(155 * side, 141, n),
        depth ? "#96ddea" : "#e7be66",
        6 / z,
      );
      line(
        c,
        point(72 * side, -175, z),
        point(72 * side, -175, z + 0.6),
        "#e6eded",
        10 / z,
      );
    }
  }
  const bx = 214 + Math.sin(now / 2500) * 12,
    by = 181;
  c.save();
  c.beginPath();
  c.moveTo(center, 157);
  c.lineTo(center - 340, 365);
  c.lineTo(center + 340, 365);
  c.closePath();
  c.clip();
  for (let t = 0; t < 14; t++) {
    const py = 157 + 190 / (t * 0.55 + 1);
    line(c, { x: 0, y: py }, { x: 640, y: py }, "#141c2426", 1);
  }
  for (let t = -4; t <= 4; t++)
    line(c, point(t * 58, 190, 1), point(t * 58, 190, 12), "#26313d33", 1);
  c.restore();
  c.fillStyle = depth ? "#5ac2c4" : "#715e4c";
  c.fillRect(bx, by, 83, 57);
  c.fillStyle = depth ? "#81d9d6" : "#ad906f";
  c.fillRect(bx, by, 70, 53);
  c.fillStyle = "#dbd9c9";
  c.fillRect(bx + 13, by + 11, 22, 12);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = "#584c44";
    c.fillRect(bx + i * 30, by + 54, 12, 5);
  }
  if (overlay) {
    c.strokeStyle = "#6ee7b7";
    c.lineWidth = 2;
    c.strokeRect(bx - 4, by - 4, 91, 68);
    c.fillStyle = "#6ee7b7";
    c.fillRect(bx - 4, by - 29, 125, 25);
    c.fillStyle = "#081a13";
    c.font = '16px "JetBrains Mono"';
    c.fillText("pallet  0.96", bx + 1, by - 11);
  }
}

const tools = [
  ["Pan", Hand],
  ["2D Pose", MousePointer2],
  ["Nav Goal", MapPin],
  ["Waypoint", Route],
] as const;
export default function Stage({ s }: { s: Snapshot }) {
  const map = useRef<HTMLCanvasElement>(null),
    cam = useRef<HTMLCanvasElement>(null);
  const [view, set] = useState(origin),
    [mouse, hover] = useState<Pose2D>(),
    [drag, draw] = useState<{
      from: Point;
      to: Point;
      view: View;
      tool: MapTool;
    }>();
  const cache = useRef<{
    grid: Snapshot["map"];
    pack: string;
    image: HTMLCanvasElement;
  }>(undefined);
  const { swapped, collapsed, stream, tool } = s.ui;
  const ui = (value: Partial<Snapshot["ui"]>) =>
    dispatch({ type: "ui", value });
  const zoom = (factor: number) =>
    set((v) => ({ ...v, zoom: Math.min(6, Math.max(0.4, v.zoom * factor)) }));
  useEffect(() => {
    const el = map.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [swapped, collapsed]);
  useEffect(() => {
    if (map.current) {
      if (
        cache.current?.grid !== s.map ||
        cache.current.pack !== currentPack(s)
      )
        cache.current = {
          grid: s.map,
          pack: currentPack(s),
          image: mapImage(s),
        };
      paintMap(
        map.current,
        s,
        view,
        cache.current.image,
        drag?.tool === "Pan" ? undefined : drag,
      );
    }
    if (cam.current && s.protocol === "Mock")
      camera(cam.current, s, s.telemetry.time);
  }, [s, drag, view]);
  const pos = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  function world(p: Point) {
    return projection(
      s,
      map.current!.clientWidth,
      map.current!.clientHeight,
      view,
    ).world(p);
  }
  function aimed(from: Point, to: Point) {
    return {
      ...world(from),
      yaw:
        Math.hypot(to.x - from.x, to.y - from.y) > 3
          ? Math.atan2(from.y - to.y, to.x - from.x) + s.map.origin.yaw
          : 0,
    };
  }
  const canvas = (
    <canvas
      className={
        "block h-full w-full touch-none " +
        (tool === "Pan"
          ? "cursor-grab active:cursor-grabbing"
          : "cursor-crosshair")
      }
      aria-label="Navigation map"
      ref={map}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        draw({ from: pos(e), to: pos(e), view, tool });
      }}
      onPointerMove={(e) => {
        if (!e.isPrimary) return;
        const to = pos(e);
        hover(drag && drag.tool !== "Pan" ? aimed(drag.from, to) : world(to));
        if (!drag) return;
        if (drag.tool === "Pan")
          set({
            ...drag.view,
            dx: drag.view.dx + to.x - drag.from.x,
            dy: drag.view.dy + to.y - drag.from.y,
          });
        else draw({ ...drag, to });
      }}
      onPointerLeave={() => hover(undefined)}
      onPointerCancel={() => draw(undefined)}
      onPointerUp={(e) => {
        if (!drag || !e.isPrimary) return;
        if (!s.ui.showcase && drag.tool !== "Pan" && s.map.width)
          dispatch({
            type: "point",
            tool: drag.tool,
            value: aimed(drag.from, pos(e)),
          });
        draw(undefined);
      }}
    />
  );
  const streamSelect = (
    <Select
      value={stream}
      onValueChange={(v) => ui({ stream: v as VideoStream })}
    >
      <SelectTrigger
        aria-label="Camera stream"
        size="sm"
        className="min-w-0 flex-1 border-0 px-1 text-[11px] sm:text-xs"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {["Front RGB", "Depth", "YOLO Overlay"].map((v) => (
          <SelectItem key={v} value={v}>
            {v}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  const video =
    s.protocol === "Mock" ? (
      <canvas
        aria-label="Simulated warehouse camera"
        ref={cam}
        className="block size-full"
      />
    ) : s.video ? (
      <img className="size-full object-contain" src={s.video} alt={stream} />
    ) : (
      <div className="grid h-full place-items-center text-xs">
        Waiting for frames
      </div>
    );
  return (
    <section
      className="map-stage relative isolate h-full min-h-0 overflow-hidden bg-background text-foreground"
      aria-label="Navigation workspace"
    >
      <div className="absolute inset-0">{swapped ? video : canvas}</div>
      {swapped && (
        <div className="absolute left-3 top-12 rounded-md border bg-card px-2">
          {streamSelect}
        </div>
      )}
      {!swapped && (
        <div className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2">
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={tool}
            aria-label="Map interaction"
            className="viewport-tools bg-card p-1 border"
            onValueChange={(v) => {
              if (v) ui({ tool: v as MapTool });
            }}
          >
            {tools.map(([name, Icon]) => (
              <ToggleGroupItem
                key={name}
                value={name}
                className="gap-1.5 text-xs"
                disabled={name !== "Pan" && (s.estop.latched || !s.map.width)}
              >
                <Icon className="hidden size-3.5 sm:block" />
                {name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Button
            size="icon-sm"
            variant="secondary"
            aria-label="Reset view"
            title="Reset view"
            onClick={() => set(origin)}
          >
            <RotateCcw />
          </Button>
          {tool !== "Pan" && (
            <Popover key={tool}>
              <PopoverTrigger asChild>
                <Button
                  size="icon-sm"
                  variant="secondary"
                  aria-label="Enter coordinates"
                  title="Enter coordinates"
                >
                  <Keyboard />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                aria-label="World coordinates"
                align="start"
                className="w-60"
              >
                <form
                  className="space-y-3 p-1"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const fields = new FormData(event.currentTarget);
                    dispatch({
                      type: "point",
                      tool,
                      value: {
                        x: Number(fields.get("X")),
                        y: Number(fields.get("Y")),
                        yaw: (Number(fields.get("Yaw")) * Math.PI) / 180,
                      },
                    });
                  }}
                >
                  <strong className="text-xs">
                    {tool} · World coordinates
                  </strong>
                  {(["X", "Y", "Yaw"] as const).map((field) => (
                    <div
                      className="flex items-center justify-between gap-2"
                      key={field}
                    >
                      <Label htmlFor={"map-" + field}>
                        {field} {field === "Yaw" ? "(°)" : "(m)"}
                      </Label>
                      <Input
                        required
                        autoComplete="off"
                        name={field}
                        id={"map-" + field}
                        type="number"
                        step="any"
                        className="data-font w-28"
                        defaultValue={(field === "Yaw"
                          ? (s.pose.yaw * 180) / Math.PI
                          : field === "X"
                            ? s.pose.x
                            : s.pose.y
                        ).toFixed(2)}
                      />
                    </div>
                  ))}
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!s.map.width || s.estop.latched}
                  >
                    Apply {tool}
                  </Button>
                  <div role="status" className="text-xs text-muted-foreground">
                    {s.notice}
                  </div>
                </form>
              </PopoverContent>
            </Popover>
          )}
        </div>
      )}
      <div className="absolute right-3 top-16 w-[min(292px,60%)] overflow-hidden rounded-lg border bg-card shadow-sm xl:top-3">
        <div className="flex items-center gap-1 p-1">
          {swapped ? (
            <span className="mr-auto truncate pl-2 text-xs">
              Navigation map
            </span>
          ) : (
            streamSelect
          )}
          <Button
            aria-label="Swap viewports"
            title="Swap viewports"
            variant="ghost"
            size="icon-sm"
            onClick={() =>
              ui({ swapped: !swapped, collapsed: false, tool: "Pan" })
            }
          >
            <ArrowLeftRight />
          </Button>
          <Button
            aria-label={collapsed ? "Expand inset" : "Collapse inset"}
            variant="ghost"
            size="icon-sm"
            onClick={() => ui({ collapsed: !collapsed })}
          >
            {collapsed ? <ChevronDown /> : <ChevronUp />}
          </Button>
        </div>
        {!collapsed && (
          <div className="relative aspect-video bg-zinc-950">
            {swapped ? canvas : video}
          </div>
        )}
      </div>
      {(swapped || !collapsed) && (
        <div
          className={
            "pointer-events-none absolute flex items-center justify-between text-white data-font text-[10px] " +
            (swapped
              ? "left-4 top-4 gap-2"
              : "right-5 top-[calc(4.5rem+40px)] w-[min(276px,54%)] xl:top-14")
          }
        >
          <span className="rounded bg-zinc-950 px-1.5 py-0.5">
            {new Date(s.telemetry.time).toISOString().slice(11, 19)} UTC
          </span>
          <span className="rounded bg-zinc-950 px-1.5 py-0.5">{s.fps} FPS</span>
        </div>
      )}
      {!swapped && (
        <div className="absolute right-3 bottom-14 max-sm:left-3 max-sm:right-auto max-sm:bottom-auto max-sm:top-32 flex flex-col gap-1">
          {[
            [Plus, "Zoom in", 1.2],
            [Minus, "Zoom out", 1 / 1.2],
          ].map(([Icon, label, factor]) => {
            const Glyph = Icon as typeof Plus;
            return (
              <Button
                key={String(label)}
                size="icon-sm"
                variant="secondary"
                aria-label={String(label)}
                onClick={() => zoom(Number(factor))}
              >
                <Glyph />
              </Button>
            );
          })}
        </div>
      )}
      <div className="pointer-events-none absolute bottom-2 right-3 flex flex-wrap justify-end gap-2 text-[11px] data-font">
        {mouse && (
          <span className="hidden rounded border bg-background px-2 py-1 md:block">
            Cursor {coords(mouse)}
          </span>
        )}
        <span className="flex items-center gap-2 rounded border bg-background px-2 py-1">
          <LocateFixed className="size-3.5" />
          {coords(s.pose)}
        </span>
      </div>
      {s.goal &&
        !["Running", "Paused"].includes(s.sequence.state) &&
        s.action?.state !== "Running" && (
          <Button
            className="absolute bottom-14 left-4"
            variant="secondary"
            size="sm"
            onClick={() => dispatch({ type: "stop-nav" })}
          >
            Cancel navigation
          </Button>
        )}
    </section>
  );
}

export function MiniMap({ s }: { s: Snapshot }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cache = useRef<{
    grid: Snapshot["map"];
    pack: string;
    image: HTMLCanvasElement;
  }>(undefined);
  useEffect(() => {
    if (ref.current) {
      if (
        cache.current?.grid !== s.map ||
        cache.current.pack !== currentPack(s)
      )
        cache.current = {
          grid: s.map,
          pack: currentPack(s),
          image: mapImage(s),
        };
      paintMap(ref.current, s, origin, cache.current.image);
    }
  }, [s]);
  return (
    <canvas
      ref={ref}
      aria-label="Navigation overview"
      className="block size-full"
    />
  );
}

export function BaseCamera({ s }: { s: Snapshot }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) camera(ref.current, s, s.telemetry.time);
  }, [s]);
  return (
    <canvas
      ref={ref}
      className="block size-full"
      aria-label="Simulated warehouse camera"
    />
  );
}
