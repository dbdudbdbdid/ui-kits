import { useId } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import {
  Area,
  ComposedChart,
  Curve,
  type CurveProps,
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
import { Segments } from "./transitions";
import { adapter } from "@/services/adapter";
import type { Snapshot } from "@/services/contracts";
const number = (value: number, digits = 0) =>
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
const date = (value: number, full = false) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    ...(full ? ({ year: "numeric" } as const) : {}),
  }).format(value);

const chartConfig = {
  delivered: { label: "Delivered events", color: "var(--plot-primary)" },
  failed: { label: "Failed attempts", color: "var(--plot-secondary)" },
};
// A paper-colored separator breaks the grid at line crossings. Both strokes
// use the same Recharts coordinates and contribute one series to the tooltip.
function printTrace(props: CurveProps) {
  return (
    <>
      <Curve
        points={props.points}
        type={props.type}
        stroke="var(--paper)"
        fill="none"
        strokeWidth={5}
        strokeLinecap="round"
        pointerEvents="none"
        aria-hidden
      />
      <Curve {...props} className="recharts-line-curve" />
    </>
  );
}

export function Charts({ snapshot: s }: { snapshot: Snapshot }) {
  const gradient = useId().replaceAll(":", "");
  const swiss = s.theme === "swiss";
  const glass = s.theme === "obsidian";
  const curve = swiss ? "linear" : "monotone";
  const from = s.trend[0],
    to = s.trend.at(-1);
  return (
    <>
      <section className="metrics" aria-label="Key performance indicators">
        {s.metrics.map((metric) => {
          const up = metric.change > 0;
          const change = number(
            Math.abs(metric.change),
            metric.key === "routes" ? 0 : metric.key === "rate" ? 2 : 1,
          );
          const unit =
            metric.key === "rate" ? " pp" : metric.key === "routes" ? "" : "%";
          const color =
            metric.key === "volume"
              ? "var(--plot-primary)"
              : "var(--plot-secondary)";
          return (
            <Card key={metric.key} className="metric panel crystal-module">
              <CardContent>
                <div className="metric-label">
                  <h2>{metric.label}</h2>
                  <Badge
                    variant="outline"
                    className={`data-font delta ${metric.positive ? "semantic-positive" : "semantic-warning"}`}
                  >
                    {metric.change !== 0 &&
                      (up ? <ArrowUpRight /> : <ArrowDownRight />)}
                    <span className="sr-only">
                      {metric.change === 0
                        ? "No change"
                        : up
                          ? "Increase"
                          : "Decrease"}{" "}
                      vs. previous period
                    </span>
                    {change}
                    {unit}
                  </Badge>
                </div>
                <div className="reading data-font">
                  <span>
                    {number(metric.value, metric.key === "rate" ? 2 : 0)}
                  </span>
                  <span>{metric.unit}</span>
                </div>
                <ChartContainer
                  className="spark w-full aspect-auto"
                  config={{ value: { label: metric.label, color } }}
                  role="img"
                  aria-label={metric.label + " trend"}
                >
                  <LineChart
                    data={metric.history}
                    margin={{ left: 2, right: 2, top: 4, bottom: 4 }}
                    accessibilityLayer={false}
                  >
                    <YAxis hide domain={["dataMin", "dataMax"]} />
                    <Line
                      dataKey="value"
                      stroke="var(--color-value)"
                      strokeWidth={1.35}
                      dot={false}
                      isAnimationActive={false}
                      type={curve}
                    />
                  </LineChart>
                </ChartContainer>
              </CardContent>
            </Card>
          );
        })}
      </section>
      <Card className="panel crystal-module trend">
        <div className="module-heading">
          <div className="trend-heading">
            <h2>Delivery volume</h2>
            {from && to && (
              <span className="chart-dates data-font text-muted-foreground">
                {date(from.date)} – {date(to.date, true)}
              </span>
            )}
          </div>
          <Segments
            label="Chart time range"
            id="range-picker"
            options={adapter.ranges}
            value={s.range}
            onChange={(value) =>
              void adapter.dispatch({ type: "range", value })
            }
          />
        </div>
        <CardContent className="scope-content">
          <div className="scope-data">
            <span className="legend-item">Delivered events</span>
            <span className="legend-item">Failed attempts · right axis</span>
            <span className="ml-auto data-font text-muted-foreground">
              Daily · UTC
            </span>
          </div>
          {from ? (
            <div className="plot">
              <ChartContainer
                config={chartConfig}
                className="h-full w-full aspect-auto data-font"
                role="group"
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
                        stopOpacity={0.13}
                      />
                      <stop
                        offset="100%"
                        stopColor="var(--color-delivered)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    yAxisId="volume"
                    vertical={swiss}
                    stroke="var(--border)"
                    strokeDasharray={swiss ? undefined : glass ? "3 4" : "2 3"}
                  />
                  <XAxis
                    dataKey="date"
                    padding={swiss ? { left: 4, right: 4 } : undefined}
                    tickFormatter={(value) => date(Number(value))}
                    tickLine={swiss}
                    axisLine={swiss}
                    minTickGap={50}
                    tickMargin={10}
                    fontSize={11}
                  />
                  <YAxis
                    yAxisId="volume"
                    tickFormatter={(value) =>
                      value === 0 ? "0" : `${Number(value) / 1000}k`
                    }
                    tickLine={swiss}
                    axisLine={swiss}
                    width={34}
                    fontSize={10}
                  />
                  <YAxis
                    yAxisId="failures"
                    orientation="right"
                    domain={[0, 80]}
                    tickLine={swiss}
                    axisLine={swiss}
                    width={24}
                    fontSize={10}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        indicator="dot"
                        labelFormatter={(_, payload) =>
                          payload?.[0]
                            ? date(Number(payload[0].payload.date), true)
                            : ""
                        }
                      />
                    }
                  />
                  {glass ? (
                    <Area
                      dataKey="delivered"
                      yAxisId="volume"
                      stroke="var(--color-delivered)"
                      fill={`url(#${gradient})`}
                      fillOpacity={1}
                      strokeWidth={2.15}
                      type={curve}
                      isAnimationActive={false}
                    />
                  ) : (
                    <Line
                      dataKey="delivered"
                      yAxisId="volume"
                      stroke="var(--color-delivered)"
                      strokeWidth={swiss ? 1.65 : 2.15}
                      type={curve}
                      shape={printTrace}
                      dot={false}
                      isAnimationActive={false}
                    />
                  )}
                  <Line
                    dataKey="failed"
                    yAxisId="failures"
                    stroke="var(--color-failed)"
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                    dot={false}
                    type={curve}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ChartContainer>
            </div>
          ) : (
            <p className="m-auto text-muted-foreground" role="status">
              No volume data for this period
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
