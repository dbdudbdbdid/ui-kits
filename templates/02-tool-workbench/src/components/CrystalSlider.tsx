import type { CSSProperties, ReactNode } from "react";
import { Slider } from "@/components/ui/slider";

interface LimitSliderProps {
  range: { min: number; max: number; step: number };
  value: number;
  disabled: boolean;
  glass: boolean;
  onChange: (value: number) => void;
  children: ReactNode;
}

// One Radix control across themes. The same precise number field moves into
// the right end of the glass capsule and keeps its native keyboard behavior.
export function CrystalSlider({
  range,
  value,
  disabled,
  glass,
  onChange,
  children,
}: LimitSliderProps) {
  const { min, max, step } = range;
  const valid = Number.isFinite(value) && value >= min && value <= max;
  const current = Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : min;
  const fraction = (current - min) / (max - min);

  const slider = (
    <Slider
      aria-label="Record limit"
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
      onValueChange={([next]) => onChange(next)}
    />
  );
  if (!glass)
    return (
      <div className="limit-row">
        <label htmlFor="record-limit">Record limit</label>
        {slider}
        {children}
      </div>
    );
  return (
    <div
      style={{ "--fraction": fraction } as CSSProperties}
      className="crystal-slider"
      data-disabled={disabled}
      data-invalid={!valid}
    >
      {slider}
      <div className="crystal-slider-text">
        <span>
          <label htmlFor="record-limit">Record limit</label>
        </span>
        <span className="crystal-slider-value data-font">{children}</span>
      </div>
    </div>
  );
}
