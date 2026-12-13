import { LineChart, Line, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "./ui/chart";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";
import { dispatch } from "@/services/adapter";
import type { Snapshot } from "@/services/contracts";
export default function Plot({ s }: { s: Snapshot }) {
  const { channel } = s.ui;
  return (
    <div className="px-3">
      <div className="flex items-center justify-between gap-2 py-1.5 text-[11px]">
        <span className="data-font">Linear · m/s</span>
        <ToggleGroup
          type="single"
          size="sm"
          value={channel}
          onValueChange={(v) => {
            if (v)
              dispatch({ type: "ui", value: { channel: v as typeof channel } });
          }}
          aria-label="Second channel"
        >
          <ToggleGroupItem className="text-[11px]" value="angular">
            Angular · rad/s
          </ToggleGroupItem>
          <ToggleGroupItem className="text-[11px]" value="current">
            Current · A
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <ChartContainer
        aria-label="Live dual-channel telemetry"
        role="img"
        className="h-[120px] w-full aspect-auto data-font"
        config={{
          linear: { label: "Linear (m/s)", color: "var(--primary)" },
          angular: { label: "Angular (rad/s)", color: "var(--metric-y)" },
          current: { label: "Current (A)", color: "var(--metric-temperature)" },
        }}
      >
        <LineChart data={s.samples}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="time"
            minTickGap={48}
            fontSize={10}
            tickFormatter={(t) => new Date(t).toTimeString().slice(0, 8)}
          />
          <YAxis width={32} fontSize={10} />
          <ChartTooltip content={<ChartTooltipContent hideLabel />} />
          {["linear", channel].map((k) => (
            <Line
              key={k}
              dataKey={k}
              stroke={"var(--color-" + k + ")"}
              strokeWidth={1.6}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ChartContainer>
    </div>
  );
}
