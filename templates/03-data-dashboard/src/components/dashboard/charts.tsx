import { useId } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { adapter } from "@/services/adapter";
import type { Snapshot, TimeRange } from "@/services/contracts";
const number = (value: number, digits = 0) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
const date = (value: number, full = false) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(full ? ({ year: "numeric" } as const) : {}),
  }).format(value);
const colors = {
  volume: "var(--primary)",
  rate: "var(--metric-samples)",
  latency: "var(--metric-temperature)",
  routes: "var(--metric-y)",
};
const chartConfig = {
  delivered: { label: "Delivered events", color: "var(--primary)" },
  failed: { label: "Failed attempts", color: "var(--metric-temperature)" },
};
export function Charts({ snapshot: s }: { snapshot: Snapshot }) {
  const gradient = useId().replaceAll(":", "");
  return (
    <>
      <section
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Key performance indicators"
      >
        {s.metrics.map((metric) => (
          <Card key={metric.key} className="gap-0 py-4 shadow-xs">
            <CardContent className="px-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs text-muted-foreground">
                  {metric.label}
                </h2>
                <Badge
                  variant="outline"
                  className={`data-font text-[10px] ${metric.positive ? "semantic-positive" : "semantic-warning"}`}
                >
                  {metric.change >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                  {number(
                    Math.abs(metric.change),
                    metric.key === "routes" ? 0 : 1,
                  )}
                  {metric.key === "rate"
                    ? "pp"
                    : metric.key === "routes"
                      ? ""
                      : "%"}
                </Badge>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="data-font text-2xl font-medium tracking-tight">
                  {number(metric.value, metric.key === "rate" ? 2 : 0)}
                </span>
                <span className="data-font text-[10px] text-muted-foreground">
                  {metric.unit}
                </span>
              </div>
              <div className="mt-2 flex items-end justify-between gap-3">
                <p className="text-[10px] text-muted-foreground">
                  vs. previous period
                </p>
                <ChartContainer
                  className="h-7 w-28 shrink-0 aspect-auto"
                  config={{
                    value: { label: metric.label, color: colors[metric.key] },
                  }}
                  role="img"
                  aria-label={`${metric.label} trend`}
                >
                  <LineChart
                    data={metric.history}
                    margin={{ left: 2, right: 2, top: 3, bottom: 3 }}
                  >
                    <YAxis hide domain={["dataMin", "dataMax"]} />
                    <Line
                      dataKey="value"
                      stroke="var(--color-value)"
                      strokeWidth={1.5}
                      dot={false}
                      isAnimationActive={false}
                      type="monotone"
                    />
                  </LineChart>
                </ChartContainer>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>
      <Card className="gap-0 py-0 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold">Delivery volume</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {date(s.trend[0].date)} – {date(s.trend.at(-1)!.date, true)}
            </p>
          </div>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={s.range}
            onValueChange={(value) => {
              if (value)
                void adapter.dispatch({
                  type: "range",
                  value: value as TimeRange,
                });
            }}
            aria-label="Chart time range"
          >
            {adapter.ranges.map((range) => (
              <ToggleGroupItem
                key={range.value}
                value={range.value}
                className="data-font text-[11px]"
              >
                {range.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <CardContent className="px-3 pt-4 pb-3 sm:px-5">
          <ChartContainer
            config={chartConfig}
            className="h-[205px] w-full aspect-auto data-font"
            role="img"
            aria-label="Daily delivered events and failed attempts"
          >
            <ComposedChart
              data={s.trend}
              margin={{ left: 0, right: 0, top: 4, bottom: 0 }}
              accessibilityLayer
            >
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--color-delivered)"
                    stopOpacity={0.18}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--color-delivered)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeDasharray="3 4"
              />
              <XAxis
                dataKey="date"
                tickFormatter={(value) => date(Number(value))}
                tickLine={false}
                axisLine={false}
                minTickGap={50}
                tickMargin={10}
                fontSize={10}
              />
              <YAxis
                yAxisId="volume"
                tickFormatter={(value) => `${Number(value) / 1000}k`}
                tickLine={false}
                axisLine={false}
                width={34}
                fontSize={10}
              />
              <YAxis
                yAxisId="failures"
                orientation="right"
                domain={[0, 80]}
                tickLine={false}
                axisLine={false}
                width={24}
                fontSize={10}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    indicator="dot"
                    labelFormatter={(_, payload) =>
                      date(Number(payload?.[0]?.payload?.date), true)
                    }
                  />
                }
              />
              <Area
                dataKey="delivered"
                yAxisId="volume"
                stroke="var(--color-delivered)"
                fill={`url(#${gradient})`}
                fillOpacity={1}
                strokeWidth={1.8}
                type="monotone"
                isAnimationActive={false}
              />
              <Line
                dataKey="failed"
                yAxisId="failures"
                stroke="var(--color-failed)"
                strokeWidth={1.4}
                strokeDasharray="4 3"
                dot={false}
                type="monotone"
                isAnimationActive={false}
              />
            </ComposedChart>
          </ChartContainer>
          <div className="mt-2 flex flex-wrap items-center gap-5 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-primary" />
              Delivered events
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-[var(--metric-temperature)]" />
              Failed attempts · right axis
            </span>
            <span className="ml-auto hidden sm:inline">
              Daily aggregation · UTC
            </span>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
