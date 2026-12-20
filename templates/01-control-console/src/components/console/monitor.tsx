import { AnimatedNumber } from "./AnimatedNumber";
import { Plate } from "./transitions";
import { useId } from "react";
import { Activity, Radio, Waves } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ComposedChart,
  Area,
  XAxis,
  YAxis,
  ReferenceLine,
  ScatterChart,
  Scatter,
  ZAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adapter } from "@/services/adapter";
import type { MonitorTab, Snapshot } from "@/services/contracts";

const n = (value: number, digits = 2) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
const config = {
  x: { label: "Channel A", color: "var(--plot-primary)" },
  y: { label: "Channel B", color: "var(--plot-secondary)" },
};

export function Monitor({ snapshot: s }: { snapshot: Snapshot }) {
  const gradientId = useId().replace(/:/g, "");
  const { ui, telemetry: t } = s;
  const swiss = s.theme === "swiss";
  const obsidian = s.theme === "obsidian";
  const curve = swiss ? "linear" : "monotone";
  const connected = s.connection === "connected";
  return (
    <section className="monitor h-full" aria-labelledby="monitor-title">
      <Tabs
        className="monitor-layout flex h-full flex-col"
        value={ui.tab}
        onValueChange={(value) =>
          void adapter.dispatch({ type: "tab", value: value as MonitorTab })
        }
      >
        <div className="scope panel crystal-module flex min-h-0 flex-1 flex-col">
          <div className="scope-heading">
            <div>
              <div className="flex items-center gap-2">
                <h1
                  id="monitor-title"
                  className="text-base font-semibold tracking-tight"
                >
                  Signal monitor
                </h1>
                <Badge variant="outline" className="data-font text-[10px]">
                  {s.target.channel}
                </Badge>
              </div>
            </div>
            <TabsList className="segment graph-tabs" aria-label="Signal view">
              <TabsTrigger value="waveform">
                <Plate id="monitor-tab" active={ui.tab === "waveform"} />
                <Waves className="size-3.5" />
                Waveform
              </TabsTrigger>
              <TabsTrigger value="trajectory">
                <Plate id="monitor-tab" active={ui.tab === "trajectory"} />
                <Activity className="size-3.5" />
                Trajectory
              </TabsTrigger>
              <TabsTrigger value="telemetry">
                <Plate id="monitor-tab" active={ui.tab === "telemetry"} />
                <Radio className="size-3.5" />
                Telemetry
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent
            value={ui.tab}
            className="m-0 flex min-h-0 flex-1 flex-col"
          >
            <div
              className="scope-content flex min-h-0 flex-1 flex-col"
              role="region"
              aria-label="Real-time monitoring viewport"
            >
              <div className="scope-data">
                <div className="channels">
                  {ui.tab === "waveform" ? (
                    <>
                      <span>Channel A</span>
                      <span>Channel B</span>
                    </>
                  ) : (
                    <span>
                      {ui.tab === "trajectory"
                        ? "X / Y position"
                        : s.target.name}
                    </span>
                  )}
                </div>
                <div className="scope-live data-font">
                  <i
                    className={connected && s.run === "running" ? "active" : ""}
                  />
                  {!connected
                    ? s.connection
                    : s.run === "running"
                      ? "Live"
                      : s.run === "halted"
                        ? "Stop latched"
                        : "Paused"}
                  <span>{n(s.parameters.frequency, 0)} Hz</span>
                </div>
              </div>
              {!connected ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                  <Radio className="size-7 text-zinc-500" />
                  <h2 className="font-medium">
                    {s.connection === "connecting"
                      ? "Connecting to target…"
                      : "Target disconnected"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Reconnect to receive signal data and send commands.
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={!!ui.pending}
                    onClick={() =>
                      void adapter.dispatch({
                        type: "command",
                        value: "connect",
                      })
                    }
                  >
                    Reconnect target
                  </Button>
                </div>
              ) : ui.tab === "telemetry" ? (
                <div className="telemetry-details flex flex-1 flex-col justify-center px-8">
                  <h2 className="mb-4 text-sm font-medium">
                    Acquisition details
                  </h2>
                  <dl className="details grid grid-cols-2 gap-x-10">
                    {[
                      ["Device", s.target.name],
                      ["Address", s.target.address],
                      ["Sample rate", `${n(t.frequency)} Hz`],
                      ["Round-trip", `${t.latency} ms`],
                      ["Sensor", `${n(t.temperature, 1)} °C`],
                      ["Session", s.target.session],
                    ].map(([label, value]) => (
                      <div className="border-b border-border py-3" key={label}>
                        <dt className="text-xs text-muted-foreground">
                          {label}
                        </dt>
                        <dd className="data-font mt-1 text-sm">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : (
                <div className="plot min-h-0 flex-1">
                  <ChartContainer
                    key={ui.tab}
                    config={config}
                    className="h-full min-h-[160px] w-full aspect-auto data-font"
                    role="img"
                    aria-label={
                      ui.tab === "waveform"
                        ? "Two-channel signal waveform"
                        : "XY position trajectory"
                    }
                  >
                    {ui.tab === "waveform" ? (
                      <ComposedChart
                        data={t.frames}
                        margin={{ left: 0, right: 10, top: 5, bottom: 5 }}
                        accessibilityLayer
                      >
                        <defs>
                          <linearGradient
                            id={gradientId}
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="var(--color-x)"
                              stopOpacity={0.13}
                            />
                            <stop
                              offset="100%"
                              stopColor="var(--color-x)"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          vertical={swiss}
                          stroke="var(--border)"
                          strokeDasharray={
                            swiss ? undefined : obsidian ? "3 4" : "2 3"
                          }
                        />
                        <XAxis
                          dataKey="time"
                          tickFormatter={(v) => `${Number(v).toFixed(0)}s`}
                          tickLine={swiss}
                          axisLine={false}
                          minTickGap={50}
                          tickMargin={12}
                          fontSize={11}
                        />
                        <YAxis
                          domain={[-16, 16]}
                          ticks={[-15, -10, -5, 0, 5, 10, 15]}
                          tickLine={false}
                          axisLine={false}
                          tickMargin={8}
                          fontSize={11}
                          width={42}
                        />
                        <ReferenceLine y={0} stroke="var(--border)" />
                        <ChartTooltip
                          content={
                            <ChartTooltipContent
                              indicator="dot"
                              labelFormatter={(_, payload) =>
                                `${Number(payload?.[0]?.payload?.time ?? 0).toFixed(1)} s`
                              }
                            />
                          }
                        />
                        <Area
                          fill={`url(#${gradientId})`}
                          fillOpacity={obsidian ? 1 : 0}
                          type={curve}
                          dataKey="x"
                          stroke="var(--color-x)"
                          strokeWidth={swiss ? 1.65 : 2.15}
                          dot={false}
                          isAnimationActive={false}
                        />
                        <Line
                          type={curve}
                          dataKey="y"
                          stroke="var(--color-y)"
                          strokeWidth={1.5}
                          strokeDasharray="5 4"
                          dot={false}
                          isAnimationActive={false}
                        />
                      </ComposedChart>
                    ) : (
                      <ScatterChart
                        margin={{ left: 0, right: 16, top: 5, bottom: 5 }}
                        accessibilityLayer
                      >
                        <CartesianGrid
                          stroke="var(--border)"
                          strokeDasharray={
                            swiss ? undefined : obsidian ? "3 4" : "2 3"
                          }
                        />
                        <XAxis
                          type="number"
                          dataKey="x"
                          domain={[-16, 16]}
                          tickLine={false}
                          axisLine={false}
                          fontSize={11}
                          name="Position X"
                          unit=" mm"
                        />
                        <YAxis
                          type="number"
                          dataKey="y"
                          domain={[-12, 12]}
                          tickLine={false}
                          axisLine={false}
                          fontSize={11}
                          name="Position Y"
                          width={42}
                        />
                        <ZAxis range={[8, 8]} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Scatter
                          name="Position"
                          data={t.frames}
                          fill="var(--color-x)"
                          line
                          isAnimationActive={false}
                        />
                      </ScatterChart>
                    )}
                  </ChartContainer>
                </div>
              )}
              <div className="scope-caption text-muted-foreground">
                <span>
                  {s.target.name}
                  <span className="data-font"> · {s.target.session}</span>
                </span>
                <span className="data-font">
                  {ui.tab === "waveform"
                    ? "24 s window · mm"
                    : ui.tab === "trajectory"
                      ? "XY · mm"
                      : s.target.channel}
                </span>
              </div>
            </div>
          </TabsContent>
        </div>
        <div className="metrics">
          {(
            [
              {
                label: "Position X",
                value: n(t.position.x),
                unit: "mm",
                key: "x",
              },
              {
                label: "Position Y",
                value: n(t.position.y),
                unit: "mm",
                key: "y",
              },
              {
                label: "Temperature",
                value: n(t.temperature, 1),
                unit: "°C",
                key: "temperature",
              },
              {
                label: "Samples acquired",
                value: n(t.samples, 0),
                unit: "samples",
                key: "samples",
              },
            ] as const
          ).map((metric) => (
            <Card className="metric crystal-module" key={metric.key}>
              <CardContent className="px-4">
                <p className="text-xs text-muted-foreground">{metric.label}</p>
                <div className="reading">
                  <span className="data-font text-xl tracking-tight">
                    <AnimatedNumber
                      value={connected ? metric.value : "—"}
                      places={metric.key === "temperature" ? 4 : 6}
                    />
                  </span>
                  <span className="data-font text-[10px] text-muted-foreground">
                    {metric.unit}
                  </span>
                </div>
                <ChartContainer
                  config={{
                    [metric.key]: {
                      label: metric.label,
                      color:
                        metric.key === "x"
                          ? "var(--plot-primary)"
                          : "var(--plot-secondary)",
                    },
                  }}
                  className="spark h-7 w-full aspect-auto"
                  role="img"
                  aria-label={`${metric.label} history`}
                >
                  <LineChart data={t.frames}>
                    <YAxis hide domain={["dataMin", "dataMax"]} />
                    <Line
                      dataKey={metric.key}
                      type={curve}
                      stroke={`var(--color-${metric.key})`}
                      strokeWidth={1.2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ChartContainer>
              </CardContent>
            </Card>
          ))}
        </div>
      </Tabs>
    </section>
  );
}
