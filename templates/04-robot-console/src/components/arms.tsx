import { Scrub } from "./scrub";
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  CircleDot,
  Check,
  House,
  Minus,
  Plus,
  Trash2,
  Play,
  Pause,
  Square,
  RotateCcw,
  LockKeyhole,
  ChevronRight,
} from "lucide-react";
import { Button } from "./ui/button";
import { Slider } from "./ui/slider";
import { Switch } from "./ui/switch";
import { Tabs, TabsList, TabsContent, TabsTrigger } from "./ui/tabs";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogTrigger,
} from "./ui/alert-dialog";
import { dispatch } from "@/services/adapter";
import {
  armLocked,
  baseActive,
  baseLocked,
  inSequence,
  moving,
} from "@/services/manipulation";
import type { Snapshot, ArmState, ArmSpec, Jog } from "@/services/contracts";

type Props = { s: Snapshot };
function selected(s: Snapshot) {
  const i = s.arms.findIndex((a) => a.id === s.selected);
  return {
    a: s.arms[i],
    spec: s.capabilities.arms[i],
    locked: armLocked(s) || s.estop.latched || s.connection !== "Online",
  };
}
function Segment<T extends string>({
  label,
  items,
  value,
  set,
}: {
  label: string;
  items: readonly T[];
  value: T;
  set: (v: T) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      size="sm"
      type="single"
      variant="outline"
      value={value}
      onValueChange={(v) => {
        if (v) set(v as T);
      }}
    >
      {items.map((v) => (
        <ToggleGroupItem className="text-xs" key={v} value={v}>
          {v}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
export function ArmToolbar({ s }: Props) {
  const { a, spec, locked } = selected(s);
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2">
      <h1 className="mr-auto flex items-center gap-2 text-sm font-semibold">
        <Bot className="size-4 text-muted-foreground" />
        {spec.label}
      </h1>
      <Button
        variant="outline"
        size="sm"
        disabled={locked || !!a.fault}
        onClick={() =>
          dispatch({
            type: "arm",
            id: a.id,
            op: a.enabled ? "disable" : "enable",
          })
        }
      >
        {a.enabled ? "Disable" : "Enable"}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={locked || !a.fault}
        onClick={() => dispatch({ type: "arm", id: a.id, op: "clear-fault" })}
      >
        <RotateCcw />
        Clear Fault
      </Button>
      <div className="flex items-center gap-3 text-xs sm:border-l sm:pl-4">
        <Scrub
          key={a.id + "label"}
          a={a}
          field="speed"
          disabled={locked}
          label
        />
        <Slider
          className="w-28"
          aria-label="Arm speed"
          min={5}
          max={100}
          step={1}
          value={[a.speed]}
          disabled={locked}
          onValueChange={([value]) =>
            dispatch({ type: "arm", id: a.id, op: "speed", value })
          }
        />
        <Scrub key={a.id} a={a} field="speed" disabled={locked} />
      </div>
    </div>
  );
}
function JogKey({
  a,
  j,
  label,
  disabled,
}: {
  a: ArmState;
  j: Jog;
  label: string;
  disabled: boolean;
}) {
  const held = useRef(false);
  const start = () => {
    if (held.current || disabled) return;
    held.current = !j.step;
    dispatch({ type: "arm", id: a.id, op: "jog", value: j });
  };
  const end = () => {
    if (!held.current) return;
    held.current = false;
    dispatch({ type: "arm", id: a.id, op: "stop" });
  };
  useEffect(() => {
    window.addEventListener("blur", end);
    window.addEventListener("pagehide", end);
    document.addEventListener("visibilitychange", end);
    return () => {
      window.removeEventListener("blur", end);
      window.removeEventListener("pagehide", end);
      document.removeEventListener("visibilitychange", end);
      end();
    };
  }, [a.id]);
  const active =
    a.jog?.axis === j.axis && a.jog.sign === j.sign && a.jog.space === j.space;
  return (
    <Button
      size="icon-sm"
      variant={active ? "secondary" : "outline"}
      aria-label={(j.sign === 1 ? "Increase " : "Decrease ") + label}
      className="touch-none select-none"
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      }}
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < b.left ||
          e.clientY < b.top ||
          e.clientX > b.right ||
          e.clientY > b.bottom
        )
          end();
      }}
      onPointerLeave={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onPointerUp={end}
      onBlur={end}
      onKeyDown={(e) => {
        if (["Enter", " "].includes(e.key)) {
          e.preventDefault();
          if (!e.repeat) start();
        }
      }}
      onKeyUp={(e) => {
        if (["Enter", " "].includes(e.key)) end();
      }}
      onClick={(e) => {
        if (e.detail === 0 && !held.current) {
          start();
          end();
        }
      }}
    >
      {j.sign === 1 ? <Plus /> : <Minus />}
    </Button>
  );
}
function EndTool({
  a,
  spec,
  disabled,
}: {
  a: ArmState;
  spec: ArmSpec;
  disabled: boolean;
}) {
  const grip = spec.endEffector === "gripper",
    force = spec.endEffector === "force-tool",
    id = a.id;
  return (
    <div className="space-y-3 border-t pt-4">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">End-effector</h2>
        <Badge variant="outline" className="data-font">
          {grip ? "Gripper" : force ? "Force tool" : "Digital I/O"}
        </Badge>
      </div>
      {spec.endEffector !== "io" && (
        <>
          <div className="flex justify-between text-xs">
            <Scrub
              key={id + "label"}
              a={a}
              field={grip ? "opening" : "target"}
              disabled={disabled}
              label
            />
            <Scrub
              key={id}
              a={a}
              field={grip ? "opening" : "target"}
              disabled={disabled}
            />
          </div>
          <Slider
            aria-label={grip ? "Gripper opening" : "Target force"}
            disabled={disabled}
            min={grip ? 0 : 1}
            max={grip ? 100 : 40}
            step={1}
            value={[grip ? a.opening : a.target]}
            onValueChange={([value]) =>
              dispatch({
                type: "arm",
                id,
                op: grip ? "opening" : "target",
                value,
              })
            }
          />
        </>
      )}
      {!grip && (
        <label className="flex items-center justify-between pr-3 text-xs">
          {force ? "Force control" : "Output"}
          <Switch
            checked={a.active}
            disabled={disabled}
            onCheckedChange={(value) =>
              dispatch({ type: "arm", id, op: "active", value })
            }
          />
        </label>
      )}
    </div>
  );
}
function Teach({ a, locked }: { a: ArmState; locked: boolean }) {
  const id = a.id,
    disabled = locked || moving(a);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Button
          className="hover:bg-primary hover:underline"
          size="sm"
          disabled={disabled}
          onClick={() => dispatch({ type: "arm", id, op: "record" })}
        >
          <CircleDot />
          Record Pose
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={disabled || !a.enabled}
          onClick={() => dispatch({ type: "arm", id, op: "home" })}
        >
          <House />
          Move Home
        </Button>
      </div>
      <h2 className="flex justify-between font-medium">
        Teaching points<span className="data-font">{a.poses.length}</span>
      </h2>
      {!a.poses.length && (
        <p className="text-xs text-muted-foreground">
          Record the current position to replay it here.
        </p>
      )}
      <div className="max-h-96 divide-y overflow-auto">
        {a.poses.map((p) => (
          <div key={p.id} className="space-y-2 py-3">
            <div className="flex justify-between data-font text-[11px]">
              <span>P{String(p.id).padStart(2, "0")}</span>
              {p.tcp
                .slice(0, 3)
                .map((v) => v.toFixed(1))
                .join(" / ")}{" "}
              mm
            </div>
            <div className="flex items-center gap-2">
              {(["MoveJ", "MoveL"] as const).map((op) => (
                <Button
                  size="sm"
                  className="flex-1"
                  variant="outline"
                  key={op}
                  disabled={disabled || !a.enabled}
                  onClick={() => dispatch({ type: "arm", id, op, value: p.id })}
                >
                  {op}
                </Button>
              ))}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={disabled}
                    aria-label={"Delete point " + p.id}
                  >
                    <Trash2 />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogTitle>Delete point {p.id}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This removes the recorded pose from this arm.
                  </AlertDialogDescription>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() =>
                        dispatch({ type: "arm", id, op: "delete", value: p.id })
                      }
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export function ArmPanel({ s }: Props) {
  const { a, spec, locked } = selected(s);
  const [space, setSpace] = useState<Jog["space"]>("Joint"),
    [frame, setFrame] = useState<Jog["frame"]>("Base"),
    [step, setStep] = useState(0);
  const joint = space === "Joint";
  const state = a.fault
    ? "Fault"
    : locked
      ? "Locked"
      : !a.enabled
        ? "Disabled"
        : a.active
          ? "Active"
          : (a.move?.kind ?? (a.jog ? "Jogging" : "Enabled"));
  const reason = s.estop.latched
    ? "E-Stop latched"
    : s.connection !== "Online"
      ? "Offline"
      : inSequence(s)
        ? "Sequence owns motion"
        : baseActive(s)
          ? "Base active · arm motion locked"
          : a.fault || (!a.enabled ? "Enable the arm to jog or move." : "");
  return (
    <div
      data-controls=""
      className="h-full min-w-0 space-y-3 overflow-y-auto bg-card p-4"
    >
      <div className="flex items-center justify-between gap-1">
        {s.arms.length > 1 ? (
          <Segment
            label="Target arm"
            value={spec.label}
            items={s.capabilities.arms.map((a) => a.label)}
            set={(v) =>
              dispatch({
                type: "select-arm",
                value: s.capabilities.arms.find((a) => a.label === v)!.id,
              })
            }
          />
        ) : (
          <h2 className="font-semibold">{spec.label}</h2>
        )}
        <Badge
          variant="outline"
          className={
            "data-font text-[10px] " +
            (a.fault
              ? "semantic-negative"
              : locked
                ? "semantic-warning"
                : a.enabled
                  ? "semantic-positive"
                  : "")
          }
        >
          {state}
        </Badge>
      </div>
      {reason && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <LockKeyhole className="size-3.5 shrink-0" />
          {reason}
        </p>
      )}
      {(a.move || a.active) && !inSequence(s) && (
        <Button
          size="sm"
          variant="outline"
          className="w-full"
          onClick={() => dispatch({ type: "arm", id: a.id, op: "stop" })}
        >
          <Square />
          Stop {a.move?.kind ?? "tool"}
        </Button>
      )}
      {s.workspace === "Mission" ? (
        <Teach a={a} locked={locked} />
      ) : (
        <Tabs defaultValue="Jog" className="gap-4">
          <TabsList className="w-full">
            {["Jog", "Teach"].map((v) => (
              <TabsTrigger value={v} key={v}>
                {v}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="Jog" className="space-y-4">
            <div className="flex justify-between gap-1">
              <Segment
                label="Jog coordinates"
                items={["Joint", "Cartesian"]}
                value={space}
                set={setSpace}
              />
              <Segment
                label="Jog mode"
                items={["Hold", "Step"]}
                value={step ? "Step" : "Hold"}
                set={(v) => setStep(v === "Hold" ? 0 : 1)}
              />
            </div>
            {(!joint || step > 0) && (
              <div className="flex items-center justify-between gap-2">
                {!joint && (
                  <Segment
                    label="Reference frame"
                    items={["Base", "Tool"]}
                    value={frame}
                    set={setFrame}
                  />
                )}
                {step > 0 && (
                  <Select
                    value={String(step)}
                    onValueChange={(v) => setStep(Number(v))}
                  >
                    <SelectTrigger
                      size="sm"
                      aria-label="Step size"
                      className="data-font text-xs"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[0.1, 1, 5].map((v) => (
                        <SelectItem key={v} value={String(v)}>
                          {v}
                          {joint ? "°" : " mm / °"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}
            <div className="divide-y border-y">
              {(joint ? a.joints : a.tcp).map((v, i) => {
                const label = joint
                    ? "J" + (i + 1)
                    : ["X", "Y", "Z", "Rx", "Ry", "Rz"][i],
                  unit = joint || i >= 3 ? "°" : " mm";
                const { min, max } = joint
                  ? spec.joints[i]
                  : { min: i < 3 ? -500 : -180, max: i < 3 ? 900 : 180 };
                return (
                  <div
                    className="joint-row flex items-center gap-2 py-2"
                    key={space + i}
                    data-joint={joint ? i + 1 : undefined}
                    data-highlighted={
                      joint &&
                      (s.ui.inspect ?? s.ui.pinned)?.id === a.id &&
                      (s.ui.inspect ?? s.ui.pinned)?.index === i
                    }
                    onMouseEnter={() => {
                      if (joint)
                        dispatch({
                          type: "inspect",
                          value: { id: a.id, index: i },
                        });
                    }}
                    onMouseLeave={() => {
                      if (joint) dispatch({ type: "inspect", value: null });
                    }}
                    onFocus={() => {
                      if (joint)
                        dispatch({
                          type: "inspect",
                          value: { id: a.id, index: i },
                        });
                    }}
                    onBlur={() => {
                      if (joint) dispatch({ type: "inspect", value: null });
                    }}
                  >
                    <span className="w-6 data-font text-xs text-muted-foreground">
                      {label}
                    </span>
                    <div className="mr-2 flex-1 space-y-1.5">
                      <div className="flex justify-between data-font text-xs">
                        <span>
                          {v.toFixed(2)}
                          {unit}
                        </span>
                        {joint && (
                          <span className="text-[10px] text-muted-foreground">
                            {min}…{max}°
                          </span>
                        )}
                      </div>
                      <Progress
                        className="h-1"
                        aria-label={label + " travel"}
                        aria-valuenow={Math.round(
                          Math.min(
                            100,
                            Math.max(0, (100 * (v - min)) / (max - min)),
                          ),
                        )}
                        value={Math.min(
                          100,
                          Math.max(0, (100 * (v - min)) / (max - min)),
                        )}
                      />
                    </div>
                    {([-1, 1] as const).map((sign) => (
                      <JogKey
                        key={a.id + sign}
                        a={a}
                        label={label}
                        j={{ axis: i, sign, space, frame, step }}
                        disabled={locked || !a.enabled || !!a.move || a.active}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
            <EndTool
              a={a}
              spec={spec}
              disabled={locked || !a.enabled || !!a.jog || !!a.move}
            />
          </TabsContent>
          <TabsContent value="Teach">
            <Teach a={a} locked={locked} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
export function SequenceControls({ s }: Props) {
  const seq = s.sequence,
    busy = inSequence(s),
    paused = seq.state === "Paused";
  return (
    <div className="space-y-3 border-b p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Coordinated mission</h2>
        <Badge variant="outline" className="data-font">
          {seq.state}
        </Badge>
      </div>
      <ol>
        {seq.steps.map((label, i) => {
          const current = i === seq.index && busy,
            done = seq.state === "Complete" || (busy && i < seq.index);
          return (
            <li
              key={label}
              aria-current={current ? "step" : undefined}
              className={
                "flex h-9 items-center gap-3 rounded-md px-2 text-xs " +
                (current ? "bg-muted font-semibold" : "")
              }
            >
              <span
                className={
                  "data-font " +
                  (done ? "semantic-positive" : "text-muted-foreground")
                }
              >
                {done ? <Check className="size-4" /> : "0" + (i + 1)}
              </span>
              {label}
              {current && <ChevronRight className="ml-auto size-4" />}
            </li>
          );
        })}
      </ol>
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
            aria-label={value + " sequence"}
            size="sm"
            className={
              value === "Start"
                ? "flex-1 hover:bg-primary hover:underline"
                : "flex-1"
            }
            variant={value === "Start" ? "default" : "outline"}
            disabled={
              s.estop.latched ||
              s.connection !== "Online" ||
              (value === "Start"
                ? !paused &&
                  (baseActive(s) ||
                    baseLocked(s) ||
                    s.arms.some((a) => a.fault))
                : value === "Pause"
                  ? seq.state !== "Running"
                  : !busy)
            }
            onClick={() => dispatch({ type: "sequence", value })}
          >
            <Icon />
            {value === "Start" && paused ? "Resume" : value}
          </Button>
        ))}
      </div>
    </div>
  );
}
