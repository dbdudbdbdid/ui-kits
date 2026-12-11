import { useId } from "react";
import { Activity, Circle, Radio, Waves } from "lucide-react";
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
  const connected = s.connection === "connected";
  return (
    <section
      className="flex h-full min-h-0 flex-col gap-4 p-4 lg:p-5"
      aria-labelledby="monitor-title"
    >
      <Tabs
        className="flex min-h-0 flex-1 flex-col gap-4"
        value={ui.tab}
        onValueChange={(value) =>
          void adapter.dispatch({ type: "tab", value: value as MonitorTab })
        }
      >
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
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
            <p className="mt-1 text-xs text-muted-foreground">
              Dual-channel optical acquisition
            </p>
          </div>
          <TabsList>
            <TabsTrigger value="waveform">
              <Waves className="size-3.5" />
              Waveform
            </TabsTrigger>
            <TabsTrigger value="trajectory">
              <Activity className="size-3.5" />
              Trajectory
            </TabsTrigger>
            <TabsTrigger value="telemetry">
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
            className="dark flex min-h-[250px] flex-1 flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-sm"
            role="region"
            aria-label="Real-time monitoring viewport"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3 text-[11px]">
              <div className="flex items-center gap-2 data-font">
                <span
                  className={`size-1.5 rounded-full ${connected && s.run === "running" ? "bg-zinc-100" : "bg-zinc-600"}`}
                />
                {!connected
                  ? s.connection.toUpperCase()
                  : s.run === "running"
                    ? "LIVE ACQUISITION"
                    : s.run === "halted"
                      ? "STOP LATCHED"
                      : "ACQUISITION PAUSED"}
              </div>
              <span className="data-font text-zinc-400">
                {s.target.simulated ? "SIMULATED" : "CONNECTED"} ·{" "}
                {n(s.parameters.frequency, 0)} Hz
              </span>
            </div>
            {!connected ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                <Radio className="size-7 text-zinc-500" />
                <h2 className="font-medium">
                  {s.connection === "connecting"
                    ? "Connecting to target…"
                    : "Target disconnected"}
                </h2>
                <p className="text-xs text-zinc-400">
                  Reconnect to receive signal data and send commands.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!!ui.pending}
                  onClick={() =>
                    void adapter.dispatch({ type: "command", value: "connect" })
                  }
                >
                  Reconnect target
                </Button>
              </div>
            ) : ui.tab === "telemetry" ? (
              <div className="flex flex-1 flex-col justify-center px-8">
                <h2 className="mb-4 text-sm font-medium">
                  Acquisition details
                </h2>
                <dl className="grid grid-cols-2 gap-x-10">
                  {[
                    ["Device", s.target.name],
                    ["Address", s.target.address],
                    ["Sample rate", `${n(t.frequency)} Hz`],
                    ["Round-trip", `${t.latency} ms`],
                    ["Sensor", `${n(t.temperature, 1)} °C`],
                    ["Session", s.target.session],
                  ].map(([label, value]) => (
                    <div className="border-b border-zinc-800 py-3" key={label}>
                      <dt className="text-xs text-zinc-400">{label}</dt>
                      <dd className="data-font mt-1 text-sm">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : (
              <div className="min-h-0 flex-1 px-1 pt-5 pr-4 pb-2">
                <ChartContainer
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
                            stopOpacity={0.18}
                          />
                          <stop
                            offset="100%"
                            stopColor="var(--color-x)"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        vertical={false}
                        stroke="var(--border)"
                        strokeDasharray="3 5"
                      />
                      <XAxis
                        dataKey="time"
                        tickFormatter={(v) => `${Number(v).toFixed(0)}s`}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={50}
                        tickMargin={12}
                        fontSize={10}
                      />
                      <YAxis
                        domain={[-16, 16]}
                        ticks={[-15, -10, -5, 0, 5, 10, 15]}
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        fontSize={10}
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
                        fillOpacity={1}
                        type="monotone"
                        dataKey="x"
                        stroke="var(--color-x)"
                        strokeWidth={1.8}
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="y"
                        stroke="var(--color-y)"
                        strokeWidth={1.5}
                        strokeDasharray="5 3"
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
                        strokeDasharray="3 5"
                      />
                      <XAxis
                        type="number"
                        dataKey="x"
                        domain={[-16, 16]}
                        tickLine={false}
                        axisLine={false}
                        fontSize={10}
                        name="Position X"
                        unit=" mm"
                      />
                      <YAxis
                        type="number"
                        dataKey="y"
                        domain={[-12, 12]}
                        tickLine={false}
                        axisLine={false}
                        fontSize={10}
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
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-zinc-800 px-4 py-2.5 text-[10px] text-zinc-400">
              <div className="flex gap-5">
                <span className="flex items-center gap-1.5">
                  <Circle
                    className="size-1.5"
                    style={{
                      fill: "var(--plot-primary)",
                      color: "var(--plot-primary)",
                    }}
                  />
                  Channel A
                </span>
                <span className="flex items-center gap-1.5">
                  <Circle
                    className="size-1.5"
                    style={{
                      fill: "var(--plot-secondary)",
                      color: "var(--plot-secondary)",
                    }}
                  />
                  Channel B
                </span>
              </div>
              <span className="data-font">24 s window · mm</span>
            </div>
          </div>
        </TabsContent>
        <div className="grid shrink-0 grid-cols-2 gap-3 xl:grid-cols-4">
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
            <Card className="gap-0 py-3 shadow-xs" key={metric.key}>
              <CardContent className="px-4">
                <p className="text-xs text-muted-foreground">{metric.label}</p>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="data-font text-xl tracking-tight">
                    {connected ? metric.value : "—"}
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
                          ? "var(--primary)"
                          : metric.key === "y"
                            ? "var(--metric-y)"
                            : metric.key === "temperature"
                              ? "var(--metric-temperature)"
                              : "var(--metric-samples)",
                    },
                  }}
                  className="mt-2 h-7 w-full aspect-auto"
                  role="img"
                  aria-label={`${metric.label} history`}
                >
                  <LineChart data={t.frames}>
                    <YAxis hide domain={["dataMin", "dataMax"]} />
                    <Line
                      dataKey={metric.key}
                      type="monotone"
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
