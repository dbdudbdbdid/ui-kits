import type { MouseEvent } from "react";
import { flushSync } from "react-dom";
import { motion, type Transition } from "motion/react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { adapter } from "@/services/adapter";
import type { ThemePack } from "@/services/contracts";

export const packs = [
  { value: "obsidian", label: "Liquid Glass" },
  { value: "editorial", label: "Editorial" },
  { value: "swiss", label: "Swiss" },
] as const;

export const feel = {
  obsidian: { type: "spring", stiffness: 330, damping: 30, mass: 0.88 },
  editorial: { type: "spring", stiffness: 265, damping: 29, mass: 0.92 },
  swiss: { type: "tween", duration: 0.14, ease: [0.16, 1, 0.3, 1] },
} satisfies Record<ThemePack, Transition>;

export function Plate({ id, active }: { id: string; active: boolean }) {
  return active ? (
    <motion.span
      aria-hidden
      layoutId={id}
      className="slide-plate crystal-btn"
    />
  ) : null;
}

let lastTransition: ViewTransition | undefined;
let request = 0;

export function chooseTheme(
  value: ThemePack,
  event?: MouseEvent<HTMLButtonElement>,
) {
  const token = ++request;
  lastTransition?.skipTransition();
  if (value === adapter.getSnapshot().theme) return;
  function commit() {
    if (token === request)
      flushSync(() => {
        void adapter.dispatch({ type: "theme", value });
      });
  }
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return commit();
  const rect = event?.currentTarget.getBoundingClientRect();
  const x = event?.detail
    ? event.clientX
    : rect
      ? rect.x + rect.width / 2
      : innerWidth / 2;
  const y = event?.detail
    ? event.clientY
    : rect
      ? rect.y + rect.height / 2
      : 32;
  const radius = Math.ceil(
    Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)),
  );
  const circle = (r: number) =>
    "circle(" + r + "px at " + x + "px " + y + "px)";
  try {
    const transition = document.startViewTransition(commit);
    lastTransition = transition;
    void transition.ready
      .then(() => {
        if (token !== request) return;
        document.documentElement.animate(
          { clipPath: [circle(0), circle(radius)] },
          {
            duration: { obsidian: 510, editorial: 570, swiss: 320 }[value],
            easing: "cubic-bezier(.25,.7,.16,1)",
            pseudoElement: "::view-transition-new(root)",
            fill: "both",
          },
        );
      })
      .catch(() => transition.skipTransition());
    void transition.finished
      .catch(() => {})
      .finally(() => {
        if (lastTransition === transition) lastTransition = undefined;
      });
  } catch {
    commit();
  }
}

export function ThemePicker({ value }: { value: ThemePack }) {
  return (
    <ToggleGroup
      className="segment system-picker crystal"
      type="single"
      aria-label="Theme"
      value={value}
    >
      {packs.map(({ value: key, label }) => (
        <ToggleGroupItem
          key={key}
          value={key}
          onClick={(event) => chooseTheme(key, event)}
        >
          <Plate id="system" active={key === value} />
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

// Radix handles focus and arrow keys. A second click keeps the active value.
export function Segments<T extends string | number>({
  id,
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <ToggleGroup
      className={"segment " + id}
      aria-label={label}
      type="single"
      disabled={disabled}
      value={String(value)}
      onValueChange={(next) => {
        const item = options.find((option) => String(option.value) === next);
        if (item) onChange(item.value);
      }}
    >
      {options.map((item) => (
        <ToggleGroupItem key={item.value} value={String(item.value)}>
          <Plate id={id} active={value === item.value} />
          {item.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
