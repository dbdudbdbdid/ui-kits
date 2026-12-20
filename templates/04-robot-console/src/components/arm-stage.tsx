import { lazy, Suspense, useState, useCallback } from "react";
import {
  Camera,
  ChevronUp,
  ChevronDown,
  Box,
  ArrowLeftRight,
  TriangleAlert,
} from "lucide-react";
import { Button } from "./ui/button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
  SelectItem,
} from "./ui/select";
import { MiniMap, BaseCamera } from "./stage";
import { dispatch } from "@/services/adapter";
import { armViews } from "@/services/manipulation";
import type { ArmState, ArmView, Snapshot } from "@/services/contracts";

import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";
import { limitState } from "@/services/kinematics";
const Robot3DViewport = lazy(() => import("./Robot3DViewport"));

function Linkage({
  arm: a,
  side,
  selected,
  wire,
  grip,
}: {
  arm: ArmState;
  side: number;
  selected: boolean;
  wire: boolean;
  grip: boolean;
}) {
  const [j1, j2, j3, j4, j5, j6] = a.joints.map((v) => v || 0);
  const color = selected ? "var(--primary)" : "#71717a";
  const x = side === 0 ? 194 : 1006;
  return (
    <g
      transform={
        "translate(" + x + " 478) scale(" + (side === 0 ? 1 : -1) + " 1)"
      }
      strokeLinejoin="round"
    >
      <rect
        x="-73"
        y="-73"
        width="146"
        height="146"
        rx="16"
        stroke="#787f89"
        strokeWidth="2"
        fill={wire ? "none" : "#37404b"}
      />
      {[-56, 56].flatMap((i) =>
        [-56, 56].map((j) => (
          <circle
            key={i + "," + j}
            cx={i}
            cy={j}
            r="6"
            fill="#14191f"
            stroke="#9199a4"
          />
        )),
      )}
      {[
        [-18, 0, -92],
        [-2, 0, -77],
      ].map(([y, x, w], i) => (
        <circle
          key={i}
          cy={y}
          cx={x}
          r={-w * 0.7}
          stroke="#7a818a"
          strokeWidth="3"
          fill="#262d36"
        />
      ))}
      <g
        transform={"rotate(" + ((j1 || 0) * 0.4 + (j2 || 0) * 0.55 + 42) + ")"}
      >
        <path
          d="M-52 0 L-46 -226 Q0 -280 46 -226 L52 0 Z"
          fill={wire ? "none" : "#bcc5ce"}
          stroke="#89929f"
          strokeWidth="3"
        />
        <path
          d="M-34 -36 V-185 H34 V-36Z"
          fill={wire ? "none" : "#dce1e7"}
          stroke="#9199a4"
        />
        <path d="M-45 -66 H45 M-45 -72 H45" stroke="#454c55" strokeWidth="3" />
        <path
          d="M-50 -10 Q-85 -134 -54 -207"
          stroke="#11161b"
          strokeWidth="10"
          fill="none"
        />
        <circle r="47" stroke={color} strokeWidth="5" fill="#252d35" />
        <circle r="33" stroke="#64707d" strokeWidth="2" fill="#343f4c" />
        <circle r="6" fill={color} />
        <g
          transform={
            "translate(0 -226) rotate(" + (44 + (j3 || 0) * 0.68) + ")"
          }
        >
          <path
            d="M-43 0 L-31 -187 Q0 -220 31 -187 L43 0Z"
            fill={wire ? "none" : "#d6dce1"}
            stroke="#929da9"
            strokeWidth="3"
          />
          <rect
            x="-25"
            y="-158"
            width="50"
            height="86"
            rx="8"
            fill={wire ? "none" : "#a3acb6"}
            stroke="#8c949e"
          />
          <path
            d="M-33 -165 H33 M-33 -171 H33"
            stroke="#1d232b"
            strokeWidth="3"
          />
          <circle r="51" fill="#252e38" stroke="#88929c" strokeWidth="4" />
          <circle r="40" fill="#3e4754" stroke={color} strokeWidth="4" />
          {Array.from({ length: 8 }, (_, i) => (
            <circle
              key={i}
              r="3"
              cx="30"
              transform={"rotate(" + i * 45 + ")"}
              fill="#111419"
            />
          ))}
          <circle r="17" stroke="#7e8791" fill="#232831" />
          <g
            transform={
              "translate(0 -189) rotate(" +
              (21 + (j4 || 0) * 0.55 + (j5 || 0) * 0.6) +
              ")"
            }
          >
            <rect
              x="-27"
              y="-83"
              width="54"
              height="90"
              rx="10"
              fill={wire ? "none" : "#c7cfd8"}
              stroke="#97a2af"
              strokeWidth="2"
            />
            <circle r="35" fill="#343f49" stroke="#8c939e" strokeWidth="4" />
            <circle r="23" fill="#191e26" stroke={color} strokeWidth="3" />
            <g transform={"translate(0 -77) rotate(" + (j6 || 0) * 0.45 + ")"}>
              <rect
                x="-34"
                width="68"
                height="38"
                y="-26"
                rx="6"
                fill="#262c33"
                stroke="#969faa"
                strokeWidth="2"
              />
              <rect x="-31" width="62" height="6" y="-12" fill={color} />
              {grip ? (
                [-1, 1].map((n) => (
                  <path
                    key={n}
                    transform={
                      "scale(" + n + " 1) translate(" + a.opening * 0.27 + " 0)"
                    }
                    d="M0 -26 H16 V-87 H-3 V-70 H4 V-41 H0 Z"
                    fill="#b8c2cb"
                    stroke="#717b87"
                    strokeWidth="2"
                  />
                ))
              ) : (
                <>
                  <rect x="-16" y="-77" width="32" height="50" fill="#949faa" />
                  <rect
                    x="-27"
                    y="-86"
                    width="54"
                    height="14"
                    rx="3"
                    fill="#202733"
                    stroke="#95a0ab"
                  />
                </>
              )}
              <path
                d="M-11 -99 H11 M0 -110 V-88"
                stroke="#67e8f9"
                strokeWidth="2"
              />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}
function Scene({ s, view }: { s: Snapshot; view: ArmView }) {
  const wrist = view.endsWith("Wrist"),
    wire = view === "Joint view",
    tag = view === "Tag / Overlay",
    single = s.arms.length === 1;
  const crop = wrist
    ? view === "Right Wrist"
      ? "486 210 456 256"
      : "250 210 456 256"
    : single
      ? "0 40 840 550"
      : "0 0 1200 640";
  return (
    <svg
      role="img"
      aria-label={view + " · simulated workcell"}
      className="size-full"
      viewBox={crop}
    >
      <defs>
        <pattern
          id={"p" + view[0]}
          width="40"
          height="40"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M40 0 H0 V40"
            fill="none"
            stroke="#47505e"
            strokeWidth=".6"
          />
          <circle
            cx="20"
            cy="20"
            r={wire ? 1 : 2.3}
            fill="#10151b"
            stroke="#4d5764"
          />
        </pattern>
      </defs>
      <rect
        x="-2400"
        y="-1200"
        width="6000"
        height="3000"
        fill={wire ? "#10141b" : "#262f39"}
      />
      <rect
        x="-2400"
        y="-1200"
        width="6000"
        height="3000"
        fill={"url(#p" + view[0] + ")"}
      />
      {[66, 588].map((y) => (
        <g key={y} transform={"translate(0 " + y + ")"}>
          <path d="M-900 0 H2100" stroke="#475260" strokeWidth="19" />
          <path d="M-900 0 H2100" stroke="#11171e" strokeWidth="7" />
          {Array.from({ length: 16 }, (_, i) => (
            <rect
              key={i}
              x={33 + i * 80}
              y="-7"
              width="14"
              height="14"
              rx="3"
              fill="#929ba5"
              stroke="#19222b"
              strokeWidth="3"
            />
          ))}
        </g>
      ))}
      <g transform={"translate(" + (single ? 520 : 600) + " 342)"}>
        <rect
          x="-126"
          y="-124"
          width="252"
          height="248"
          rx="12"
          fill="#151c23"
          stroke="#6c7987"
          strokeWidth="2"
        />
        <rect
          x="-103"
          y="-104"
          width="206"
          height="208"
          rx="6"
          fill="#414b58"
          stroke="#95a0ac"
          strokeWidth="2"
        />
        {[-85, 85].flatMap((x) =>
          [-85, 85].map((y) => (
            <circle
              key={x + "," + y}
              cx={x}
              cy={y}
              r="7"
              fill="#14191f"
              stroke="#b3bac1"
              strokeWidth="2"
            />
          )),
        )}
        <rect x="-57" y="-57" width="114" height="114" fill="#e5e7eb" />
        <rect x="-48" y="-48" width="96" height="96" fill="#111418" />
        {["101101", "001001", "110100", "010111", "101010", "100011"].map(
          (l, i) =>
            l
              .split("")
              .map(
                (v, k) =>
                  v === "1" && (
                    <rect
                      key={i + "," + k}
                      x={-36 + 12 * k}
                      y={-36 + 12 * i}
                      width="12"
                      height="12"
                      fill="#e5e7eb"
                    />
                  ),
              ),
        )}
        {tag && (
          <g stroke="#67e8f9" fill="none" strokeWidth="2">
            <rect x="-65" y="-65" width="130" height="130" />
            <path d="M0 0 H140 M0 0 V-140" />
            <text x="-59" y="-81" fontSize="16" fill="#a5f3fc" stroke="none">
              TAG 07
            </text>
          </g>
        )}
      </g>
      {s.arms.map((a, i) => (
        <Linkage
          key={a.id}
          arm={a}
          side={i}
          grip={s.capabilities.arms[i].endEffector === "gripper"}
          selected={s.selected === a.id}
          wire={wire}
        />
      ))}
    </svg>
  );
}

function Feed({ s }: { s: Snapshot }) {
  if (s.protocol === "Mock")
    return s.arms.length ? (
      <Scene s={s} view={s.ui.armView} />
    ) : (
      <BaseCamera s={s} />
    );
  return s.video ? (
    <img
      alt={s.ui.armView}
      className="size-full object-contain"
      src={s.video}
    />
  ) : (
    <p className="grid size-full place-items-center text-xs text-white">
      Waiting for camera
    </p>
  );
}
export function ArmStage({ s }: { s: Snapshot }) {
  const { armView, mini } = s.ui;
  const a = s.arms.find((a) => a.id === s.selected);
  const [failed, fail] = useState(false);
  const onUnavailable = useCallback(() => fail(true), []);
  const feed = s.ui.feed;
  const hit = s.ui.inspect ?? s.ui.pinned;
  const joint =
    hit && s.capabilities.arms.find((x) => x.id === hit.id)?.joints[hit.index];
  const jointAngle = a && hit ? a.joints[hit.index] : 0;
  const model = failed ? "2D View" : "3D Model";
  const views = s.arms.length
    ? armViews(s.capabilities).filter((v) => v !== "Joint view")
    : ["Front RGB", "Depth", "YOLO Overlay"];
  const camera = (
    <Select
      value={a ? armView : s.ui.stream}
      onValueChange={(v) =>
        dispatch({
          type: "ui",
          value: a
            ? { armView: v as ArmView }
            : { stream: v as Snapshot["ui"]["stream"] },
        })
      }
    >
      <SelectTrigger
        size="sm"
        aria-label={a ? "Arm camera" : "Camera stream"}
        className="h-7 min-w-0 flex-1 truncate border-0 text-xs shadow-none dark:bg-transparent"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {views.map((v) => (
          <SelectItem key={v} value={v}>
            {v}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  const warning = s.arms.flatMap((arm, i) =>
    arm.joints.flatMap((v, j) => {
      const spec = s.capabilities.arms[i],
        status = limitState(v, spec.joints[j]);
      return status === "normal"
        ? []
        : [spec.label + " J" + (j + 1) + " · " + status];
    }),
  );
  const inset =
    "absolute right-3 top-14 z-10 w-[min(270px,52%)] max-sm:max-w-[172px] overflow-hidden rounded-lg border bg-card shadow-sm sm:top-3 lg:w-[min(270px,30%)]";
  const main = "absolute inset-0";
  const toggle = () => {
    dispatch({
      type: "ui",
      value: { mini: true, feed: !feed, inspect: null, orbit: false },
    });
  };
  const actions = (
    <>
      <Button
        aria-label="Swap viewports"
        title="Swap viewports"
        size="icon-xs"
        variant="ghost"
        onClick={toggle}
      >
        <ArrowLeftRight />
      </Button>
      <Button
        aria-label={mini ? "Collapse inset" : "Expand inset"}
        variant="ghost"
        size="icon-xs"
        onClick={() => dispatch({ type: "ui", value: { mini: !mini } })}
      >
        {mini ? <ChevronUp /> : <ChevronDown />}
      </Button>
    </>
  );
  return (
    <>
      <div className="model-stage relative min-h-0 flex-1 overflow-hidden bg-muted">
        <div className={feed ? inset : main}>
          {feed && (
            <div className="flex h-9 items-center gap-1 px-1">
              <span className="mr-auto truncate pl-1 text-xs">{model}</span>
              {actions}
            </div>
          )}
          <div
            className={
              feed
                ? mini
                  ? "relative aspect-video"
                  : "hidden"
                : "relative size-full"
            }
          >
            {failed ? (
              <div className="size-full bg-zinc-950">
                {a ? <Scene s={s} view="Joint view" /> : <MiniMap s={s} />}
              </div>
            ) : (
              <Suspense
                fallback={
                  <p
                    role="status"
                    className="grid size-full place-items-center text-xs"
                  >
                    Loading 3D viewport…
                  </p>
                }
              >
                <Robot3DViewport
                  cap={s.capabilities}
                  inset={feed}
                  instrument={(s.ui.previewPack ?? s.pack) === "instrument"}
                  orbit={s.ui.orbit}
                  showcase={s.ui.showcase}
                  envelope={s.ui.envelope}
                  onUnavailable={onUnavailable}
                />
              </Suspense>
            )}
          </div>
        </div>
        <div className={!feed ? inset : main} hidden={s.ui.showcase}>
          {!feed && (
            <div className="flex h-9 items-center gap-1 px-1">
              {camera}
              {actions}
            </div>
          )}
          {(feed || mini) && (
            <div
              className={
                "relative bg-zinc-950 " + (feed ? "size-full" : "aspect-video")
              }
            >
              <Feed s={s} />
              <div className="absolute bottom-1.5 left-2 rounded bg-zinc-950 px-1.5 py-0.5 data-font text-[10px] text-white">
                {s.protocol === "Mock" ? "SIM · " : ""}
                {s.fps} FPS
              </div>
            </div>
          )}
        </div>
        <div className="viewport-tools mode-picker absolute left-3 top-3 flex max-w-[calc(100%-24px)] flex-wrap items-center gap-1 rounded-lg border bg-card p-1 shadow-sm">
          <ToggleGroup
            aria-label="Main viewport"
            variant="outline"
            type="single"
            size="sm"
            value={feed ? "feed" : "model"}
            onValueChange={(v) => {
              if (v) toggle();
            }}
          >
            <ToggleGroupItem
              className="text-xs data-[state=on]:[&_svg]:text-primary"
              value="model"
            >
              <Box />
              {model}
            </ToggleGroupItem>
            <ToggleGroupItem
              className="text-xs data-[state=on]:[&_svg]:text-primary"
              value="feed"
            >
              <Camera />
              Camera Feed
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        {feed && (
          <div className="absolute bottom-3 left-3 w-36 rounded-md border bg-card">
            {camera}
          </div>
        )}
        {failed && (
          <p
            role="status"
            className="absolute left-3 top-16 max-w-[45%] rounded bg-card p-2 text-xs"
          >
            WebGL unavailable · 2D fallback
          </p>
        )}
        {!!warning.length && (
          <div className="absolute left-3 top-1/3 flex max-w-[55%] items-center gap-1 rounded border bg-card px-2 py-1 data-font text-[11px] semantic-warning">
            <TriangleAlert className="size-4" /> {warning.join(" / ")}
          </div>
        )}
        {!feed &&
          !failed &&
          !s.ui.showcase &&
          a &&
          hit &&
          joint &&
          hit.id === a.id && (
            <div className="joint-hud pointer-events-none absolute left-3 bottom-16 flex max-w-[calc(100%-24px)] flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border bg-card px-3 py-2 text-[11px] data-font">
              <strong>
                {a.id.toUpperCase()} / J{hit.index + 1}
              </strong>
              <span>{jointAngle.toFixed(2)}°</span>
              <span>{a.torques[hit.index].toFixed(2)} Nm</span>
              <span>
                Margin{" "}
                {Math.min(
                  joint.max - jointAngle,
                  jointAngle - joint.min,
                ).toFixed(1)}
                °
              </span>
            </div>
          )}
        {!feed && !failed && !s.ui.showcase && (
          <div className="pointer-events-none absolute right-3 bottom-3 hidden items-center gap-3 rounded border bg-card px-2 py-1.5 data-font text-[10px] text-muted-foreground sm:flex">
            {a && (
              <span>
                TCP <b className="text-red-700 dark:text-red-400">X</b>{" "}
                <b className="text-green-700 dark:text-green-400">Y</b>{" "}
                <b className="text-blue-700 dark:text-blue-400">Z</b>
              </span>
            )}
            Grid · 100 mm
          </div>
        )}
      </div>
      {a && !s.ui.showcase && (
        <div className="tcp-strip grid shrink-0 grid-cols-4 divide-x border-t bg-card py-2 data-font text-[11px] sm:text-xs lg:grid-cols-7">
          {["X", "Y", "Z", "Roll", "Pitch", "Yaw", "Fz"].map((k, i) => (
            <div key={k} className="space-y-1 px-1 sm:px-2 xl:px-4">
              <div className="text-[10px] text-muted-foreground">
                {k} / {i < 3 ? "mm" : i === 6 ? "N" : "deg"}
              </div>
              <div>
                {Number((i === 6 ? a.force : a.tcp[i]).toFixed(2)).toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
