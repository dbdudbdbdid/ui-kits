import { useRef, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { dispatch } from "@/services/adapter";
import type { ArmState } from "@/services/contracts";
type Parameter = "opening" | "target" | "speed";
const fields = {
  opening: ["Opening", "%", 0, 100],
  speed: ["Speed", "%", 5, 100],
  target: ["Target force", " N", 1, 40],
} as const;
export function Scrub({
  a,
  field,
  disabled,
  label = false,
}: {
  a: ArmState;
  field: Parameter;
  disabled: boolean;
  label?: boolean;
}) {
  const [name, unit, min, max] = fields[field];
  const value = a[field];
  const drag = useRef<{ x: number; value: number; moved: boolean } | null>(
    null,
  );
  const [draft, edit] = useState<string | null>(null);
  const apply = (v: number) =>
    dispatch({ type: "arm", id: a.id, op: field, value: v });
  const finish = () => {
    if (
      draft !== null &&
      draft.trim() &&
      !disabled &&
      Number.isFinite(Number(draft))
    )
      apply(Math.min(max, Math.max(min, Math.round(Number(draft)))));
    edit(null);
  };
  if (draft !== null && !disabled)
    return (
      <Input
        aria-label={"Set " + name}
        autoComplete="off"
        inputMode="numeric"
        className="h-6 w-14 px-1 text-right data-font text-xs"
        value={draft}
        autoFocus
        onFocus={(e) => e.target.select()}
        onChange={(e) => edit(e.target.value)}
        onBlur={finish}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            finish();
          } else if (e.key === "Escape") edit(null);
        }}
      />
    );
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={
        label ? "Adjust " + name : "Edit " + name + " " + value + unit
      }
      title={name + " · Drag to adjust, click to type"}
      disabled={disabled}
      className={
        "touch-none h-6 cursor-ew-resize px-1 text-xs " +
        (label ? "font-normal" : "min-w-11 justify-end data-font")
      }
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, value, moved: false };
      }}
      onPointerMove={(e) => {
        const start = drag.current;
        if (
          !start ||
          !e.currentTarget.hasPointerCapture(e.pointerId) ||
          disabled
        )
          return;
        const dx = e.clientX - start.x;
        if (!start.moved && Math.abs(dx) < 4) return;
        start.moved = true;
        const next = Math.min(
          max,
          Math.max(min, start.value + Math.round(dx / 4)),
        );
        if (next !== value) apply(next);
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onClick={(e) => {
        if (!drag.current?.moved || e.detail === 0) edit(String(value));
        drag.current = null;
      }}
    >
      {label ? name : value + unit}
    </Button>
  );
}
