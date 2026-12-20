import type { CSSProperties } from "react";
import { Slider } from "@/components/ui/slider";
import { adapter } from "@/services/adapter";
import type { ParameterSpec } from "@/services/contracts";
import { AnimatedNumber } from "./console/AnimatedNumber";

interface CrystalSliderProps {
  spec: ParameterSpec;
  value: number;
  disabled: boolean;
}

// The official slider owns pointer capture, keyboard stepping and the accessible
// thumb. Only its range has a minimum visual width. The entire track maps to
// min…max, including the first 44px.
export function CrystalSlider({ spec, value, disabled }: CrystalSliderProps) {
  const { min, max, step, label, key, unit } = spec;
  const valid = Number.isFinite(value) && value >= min && value <= max;
  const current = Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : min;
  const fraction = (current - min) / (max - min);
  return (
    <div
      style={{ "--fraction": fraction } as CSSProperties}
      className="crystal-slider"
      data-disabled={disabled}
      data-invalid={!valid}
    >
      <Slider
        aria-label={label + " (" + unit + ")"}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        value={[current]}
        onPointerDown={(event) => {
          if (disabled || event.button !== 0 || !event.isPrimary) {
            event.preventDefault();
            return;
          }
          event.currentTarget
            .querySelector<HTMLElement>("[role=slider]")
            ?.focus({ preventScroll: true });
        }}
        onValueChange={([next]) =>
          void adapter.dispatch({
            type: "draft",
            source: "slider",
            value: { [key]: next },
          })
        }
      />
      <div className="crystal-slider-text" aria-hidden="true">
        <span>{label}</span>
        <span className="crystal-slider-value data-font">
          <AnimatedNumber value={valid ? String(current) : "—"} />
          <span>{unit}</span>
        </span>
      </div>
    </div>
  );
}
