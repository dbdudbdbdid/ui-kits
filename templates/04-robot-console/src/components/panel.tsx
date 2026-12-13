import { useState, type PointerEvent } from "react";
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  RotateCw,
  House,
  ScanLine,
  PlugZap,
  Compass,
  Brush,
  Trash2,
  X,
  Play,
  Pause,
  Square,
  ChevronRight,
} from "lucide-react";
import { Button } from "./ui/button";
import { baseLocked } from "@/services/manipulation";
import { lazy, Suspense } from "react";
const SequenceControls = lazy(() =>
  import("./arms").then((m) => ({ default: m.SequenceControls })),
);
import { Slider } from "./ui/slider";
import { Switch } from "./ui/switch";
import { Progress } from "./ui/progress";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import {
  Table,
  TableBody,
  TableRow,
  TableCell,
  TableHead,
  TableHeader,
} from "./ui/table";
import { Popover, PopoverTrigger, PopoverContent } from "./ui/popover";
import { adapter, dispatch, input } from "@/services/adapter";
import type { Snapshot, ActionDefinition } from "@/services/contracts";
const icons = [House, PlugZap, ScanLine, Compass, Brush];
function Macro({
  def,
  i,
  disabled,
}: {
  def: ActionDefinition;
  i: number;
  disabled: boolean;
}) {
  const [value, set] = useState(def.value),
    [open, show] = useState(false);
  const Icon = icons[i] ?? Play;
  return (
    <Popover open={open} onOpenChange={show}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className="h-10 min-w-0 justify-start gap-2 px-2 text-[11px]"
        >
          <Icon className="text-muted-foreground" />
          {def.name}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        aria-label={def.name}
        className="w-60 space-y-2 p-4"
      >
        <strong>{def.name}</strong>
        <div className="flex justify-between text-xs">
          {def.parameter}
          <span className="data-font">
            {value} {def.unit}
          </span>
        </div>
        <Slider
          aria-label={def.parameter}
          value={[value]}
          min={def.min}
          max={def.max}
          onValueChange={(v) => set(v[0])}
        />
        <Button
          size="sm"
          disabled={disabled}
          onClick={() => {
            show(false);
            dispatch({ type: "action", id: def.id, value });
          }}
        >
          <Play />
          Run action
        </Button>
      </PopoverContent>
    </Popover>
  );
}
function Stick({ s, disabled }: { s: Snapshot; disabled: boolean }) {
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect(),
      x = (0.5 - (e.clientY - r.top) / r.height) * 2.5,
      y = (0.5 - (e.clientX - r.left) / r.width) * 2.5;
    if (Math.hypot(x, y) < 0.08) input.release();
    else input.move({ x, y, z: 0 });
  };
  const { x, y, z } = s.mode === "Manual" ? s.twist : { x: 0, y: 0, z: 0 };
  return (
    <div className="flex items-center justify-around gap-3">
      <button
        type="button"
        disabled={disabled}
        aria-label="Drive joystick"
        title="Drag to drive or use WASD"
        className="size-36 touch-none select-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          if (e.isPrimary && e.button === 0) {
            e.currentTarget.setPointerCapture(e.pointerId);
            move(e);
          }
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
        }}
        onPointerUp={input.release}
        onPointerCancel={input.release}
        onLostPointerCapture={input.release}
      >
        <svg viewBox="0 0 150 150" className="size-full" aria-hidden>
          <circle
            cx="75"
            cy="75"
            r="73"
            fill="var(--background)"
            stroke="var(--input)"
          />
          {Array.from({ length: 48 }, (_, i) => (
            <path
              key={i}
              transform={"rotate(" + i * 7.5 + " 75 75)"}
              d={i % 6 ? "M75 9v3" : "M75 7v7"}
              stroke="var(--muted-foreground)"
              opacity={i % 6 ? 0.35 : 0.9}
            />
          ))}
          <circle cx="75" cy="75" r="43" stroke="var(--border)" fill="none" />
          <path
            d="M75 20V130M20 75H130"
            stroke="var(--border)"
            strokeDasharray="3 3"
          />
          {[0, 90, 180, 270].map((i) => (
            <path
              key={i}
              d="M71 25l4-5 4 5"
              stroke="var(--muted-foreground)"
              strokeWidth="1.5"
              fill="none"
              transform={"rotate(" + i + " 75 75)"}
            />
          ))}
          <g
            transform={
              "translate(" +
              (75 - (y / s.linearLimit) * 42) +
              " " +
              (75 - (x / s.linearLimit) * 42) +
              ")"
            }
          >
            <circle
              r="24"
              fill="var(--secondary)"
              stroke="var(--input)"
              strokeWidth="2"
            />
            <circle r="18" fill="var(--card)" stroke="var(--border)" />
            <circle r="4" fill="var(--foreground)" />
          </g>
        </svg>
      </button>
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            ["q", RotateCcw, z > 0],
            ["w", ArrowUp, x > 0],
            ["e", RotateCw, z < 0],
            ["a", ArrowLeft, y > 0],
            ["s", ArrowDown, x < 0],
            ["d", ArrowRight, y < 0],
          ] as const
        ).map(([key, Icon, on]) => (
          <Button
            key={key}
            variant={on ? "secondary" : "outline"}
            disabled={
              disabled ||
              (!s.capabilities.base?.holonomic && ["a", "d"].includes(key))
            }
            className="h-11 w-9 flex-col gap-0.5 p-0 text-[10px] data-font"
            style={{ touchAction: "none" }}
            aria-label={"Drive " + key.toUpperCase()}
            onPointerDown={(e) => {
              if (e.isPrimary && e.button === 0) {
                e.currentTarget.setPointerCapture(e.pointerId);
                input.key(key, true);
              }
            }}
            onLostPointerCapture={input.release}
            onPointerUp={input.release}
            onPointerCancel={input.release}
            onKeyDown={(e) => {
              if (!e.repeat && [" ", "Enter"].includes(e.key))
                input.key(key, true);
            }}
            onKeyUp={input.release}
            onBlur={input.release}
          >
            <Icon />
            {key.toUpperCase()}
          </Button>
        ))}
      </div>
    </div>
  );
}
export function Panel({ s }: { s: Snapshot }) {
  const m = s.mission,
    a = s.action,
    locked = baseLocked(s) || s.estop.latched || s.connection !== "Online",
    running = a?.state === "Running",
    busy = running || !!s.goal;
  const manual = !locked && !busy && s.mode === "Manual";
  return (
    <div className="h-full min-w-0 overflow-y-auto bg-card" data-controls="">
      {s.workspace === "Base" ? (
        <>
          {baseLocked(s) && (
            <p className="semantic-warning px-4 pt-3 text-xs">
              Drive locked · stop arm or sequence first
            </p>
          )}
          <div className="space-y-4 border-b p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Chassis control</h2>
              <Badge className="data-font text-[10px]" variant="outline">
                {manual
                  ? "Manual"
                  : locked
                    ? "Locked"
                    : busy
                      ? "Task active"
                      : s.mode}
              </Badge>
            </div>
            <Stick s={s} disabled={!manual} />
            <div className="grid grid-cols-3 divide-x rounded-md border bg-background py-2 text-center text-[11px] data-font">
              {[
                ["Vx", s.twist.x],
                ["Vy", s.twist.y],
                ["ω", s.twist.z],
              ].map(([key, num]) => (
                <div key={key}>
                  <span className="mr-2 text-muted-foreground">{key}</span>
                  {Number(num).toFixed(2)}
                </div>
              ))}
            </div>
            {(["linear", "angular"] as const).map((k) => {
              const linear = k === "linear",
                v = linear ? s.linearLimit : s.angularLimit,
                name = linear ? "Linear limit" : "Angular limit";
              return (
                <div key={k} className="space-y-3 pb-1">
                  <div className="flex justify-between text-xs">
                    <span>{name}</span>
                    <span className="data-font">
                      {v.toFixed(2)}{" "}
                      <span className="text-muted-foreground">
                        {linear ? "m/s" : "rad/s"}
                      </span>
                    </span>
                  </div>
                  <Slider
                    aria-label={name}
                    disabled={locked}
                    value={[v]}
                    min={0.1}
                    max={linear ? 2 : 3}
                    step={0.05}
                    onValueChange={([value]) =>
                      dispatch({ type: "limits", [k]: value })
                    }
                  />
                </div>
              );
            })}
          </div>
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Action macros</h2>
              <Badge variant="outline" className="data-font text-[10px]">
                {a?.state ?? "Ready"}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {adapter.actions.map((def, i) => (
                <Macro key={def.id} def={def} i={i} disabled={locked || busy} />
              ))}
            </div>
            {a && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs">
                  <span>
                    {adapter.actions.find((d) => d.id === a.id)?.name}
                  </span>
                  <span className="ml-auto data-font">
                    {Math.floor(a.progress)}%
                  </span>
                  {running && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => dispatch({ type: "cancel-action" })}
                    >
                      <X />
                      Cancel action
                    </Button>
                  )}
                </div>
                <Progress aria-label="Macro progress" value={a.progress} />
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {s.sequence.steps.length > 0 && (
            <Suspense fallback={<p role="status">Loading sequence…</p>}>
              <SequenceControls s={s} />
            </Suspense>
          )}
          {s.arms.some((a) => a.active || a.move || a.jog) &&
            s.sequence.state !== "Running" && (
              <p className="semantic-warning px-4 pt-3 text-xs">
                Stop arm motion before navigating
              </p>
            )}
          <div className="space-y-3 border-b p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Patrol queue</h2>
              <Badge variant="outline" className="data-font">
                {m.state}
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy || locked || !m.points.length}
                onClick={() => dispatch({ type: "clear" })}
              >
                Clear
              </Button>
            </div>
            <div className="max-h-56 overflow-y-auto">
              {!m.points.length ? (
                <p className="py-4 text-xs text-muted-foreground">
                  Choose Waypoint and click the map to add a stop.
                </p>
              ) : (
                m.points.map((p, i) => (
                  <div
                    key={p.id}
                    className={
                      "flex items-center gap-1 border-b py-2 data-font text-[11px] " +
                      (m.index === i && ["Running", "Paused"].includes(m.state)
                        ? "bg-muted font-semibold"
                        : "")
                    }
                  >
                    {m.index === i &&
                      ["Running", "Paused"].includes(m.state) && (
                        <ChevronRight className="size-3" />
                      )}
                    WP {i + 1} · {p.x.toFixed(2)}, {p.y.toFixed(2)} m ·{" "}
                    {Math.round((p.yaw * 180) / Math.PI)}°{" "}
                    <Button
                      className="ml-auto"
                      aria-label={"Remove waypoint " + (i + 1)}
                      size="icon-xs"
                      variant="ghost"
                      disabled={busy || locked}
                      onClick={() => dispatch({ type: "delete", id: p.id })}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))
              )}
            </div>
            <div className="flex justify-between">
              <Label htmlFor="loop">Loop patrol</Label>
              <Switch
                id="loop"
                checked={m.loop}
                disabled={locked}
                onCheckedChange={(value) => dispatch({ type: "loop", value })}
              />
            </div>
            <div className="flex gap-2">
              {(
                [
                  ["Start", Play],
                  ["Pause", Pause],
                  ["Cancel", Square],
                ] as const
              ).map(([value, Icon]) => (
                <Button
                  key={value}
                  className="flex-1"
                  size="sm"
                  variant={
                    value === "Start" && !s.sequence.steps.length
                      ? "default"
                      : "outline"
                  }
                  disabled={
                    locked ||
                    running ||
                    !m.points.length ||
                    (value === "Start"
                      ? !!s.goal && m.state !== "Paused"
                      : value === "Pause"
                        ? m.state !== "Running"
                        : !["Paused", "Running"].includes(m.state))
                  }
                  onClick={() => dispatch({ type: "mission", value })}
                >
                  <Icon />
                  {m.state === "Paused" && value === "Start" ? "Resume" : value}
                </Button>
              ))}
            </div>
          </div>
          {!s.sequence.steps.length && (
            <div className="space-y-3 p-4">
              <h2 className="font-semibold">Drive motors</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Motor</TableHead>
                    <TableHead>Temp.</TableHead>
                    <TableHead>Load</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {s.telemetry.motors.map((motor) => (
                    <TableRow key={motor.name} className="text-xs">
                      <TableCell>{motor.name}</TableCell>
                      <TableCell className="data-font">
                        {motor.temp} °C
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 data-font">
                          <Progress
                            aria-label={motor.name + " load"}
                            value={motor.load}
                            className="w-12"
                          />
                          {motor.load}%
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
