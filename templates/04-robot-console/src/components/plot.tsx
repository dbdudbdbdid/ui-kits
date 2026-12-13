import { LineChart, Line, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "./ui/chart";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { dispatch } from "@/services/adapter";
import type { Snapshot } from "@/services/contracts";
export default function Plot({ s }: { s: Snapshot }) {
  const { channel } = s.ui;
  const arm = channel === "arm",
    target = s.arms.find((a) => a.id === s.selected);
  const data = s.samples.map((d) => ({
    ...d,
    torque: d.arms[s.selected]?.torques[s.ui.joint],
    force: d.arms[s.selected]?.force,
  }));
  return (
    <div className="px-3">
      <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-[11px]">
        {arm ? (
          <Select
            value={String(s.ui.joint)}
            onValueChange={(v) =>
              dispatch({ type: "ui", value: { joint: Number(v) } })
            }
          >
            <SelectTrigger
              size="sm"
              aria-label="Torque joint"
              className="data-font text-[11px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {target?.joints.map((_, i) => (
                <SelectItem key={i} value={String(i)}>
                  J{i + 1} · Nm / Fz · N
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="data-font">Linear · m/s</span>
        )}
        <ToggleGroup
          type="single"
          size="sm"
          value={channel}
          onValueChange={(v) => {
            if (v)
              dispatch({ type: "ui", value: { channel: v as typeof channel } });
          }}
          aria-label="Telemetry channels"
        >
          {s.capabilities.base?.enabled && (
            <ToggleGroupItem className="text-[11px]" value="angular">
              Angular · rad/s
            </ToggleGroupItem>
          )}
          {s.capabilities.base?.enabled && (
            <ToggleGroupItem className="text-[11px]" value="current">
              Current · A
            </ToggleGroupItem>
          )}
          {target && (
            <ToggleGroupItem className="text-[11px]" value="arm">
              {s.capabilities.arms.find((a) => a.id === s.selected)?.label}
            </ToggleGroupItem>
          )}
        </ToggleGroup>
      </div>
      <ChartContainer
        aria-label="Live dual-channel telemetry"
        role="img"
        className="h-[120px] w-full aspect-auto data-font"
        config={{
          torque: { label: "Torque (Nm)", color: "var(--primary)" },
          force: { label: "Fz (N)", color: "var(--metric-y)" },
          linear: { label: "Linear (m/s)", color: "var(--primary)" },
          angular: { label: "Angular (rad/s)", color: "var(--metric-y)" },
          current: { label: "Current (A)", color: "var(--metric-temperature)" },
        }}
      >
        <LineChart data={data}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="time"
            minTickGap={48}
            fontSize={10}
            tickFormatter={(t) => new Date(t).toTimeString().slice(0, 8)}
          />
          <YAxis width={32} fontSize={10} />
          <ChartTooltip content={<ChartTooltipContent hideLabel />} />
          {(arm ? ["torque", "force"] : ["linear", channel]).map((k) => (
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
