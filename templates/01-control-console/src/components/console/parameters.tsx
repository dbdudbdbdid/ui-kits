import { CrystalSlider } from "@/components/CrystalSlider";
import { Plate } from "./transitions";
import { useRef, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AnimatedNumber } from "./AnimatedNumber";
import { Check, Loader2, RotateCcw, OctagonX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { adapter } from "@/services/adapter";
import type { ParameterSpec, Profile, Snapshot } from "@/services/contracts";

export function ParametersPanel({ snapshot: s }: { snapshot: Snapshot }) {
  const { ui } = s;
  const form = useRef<HTMLFormElement>(null);
  const disabled = !!ui.pending || s.connection !== "connected";
  const dirty = JSON.stringify(ui.draft) !== JSON.stringify(s.parameters);
  return (
    <div className="parameters panel crystal-module flex h-full min-h-0 flex-col bg-card">
      <div className="parameters-header flex h-14 shrink-0 items-center justify-between border-b px-5">
        <h2 className="text-sm font-semibold">Parameters</h2>
        <Badge variant="outline" className="data-font text-[11px]">
          rev. {s.revision}
        </Badge>
      </div>
      <div className="parameters-scroll min-h-0 flex-1 overflow-auto px-5 py-5">
        <form
          id="parameter-form"
          ref={form}
          onSubmit={(event) => {
            event.preventDefault();
            void adapter.dispatch({ type: "command", value: "apply" });
          }}
        >
          <fieldset disabled={disabled} className="space-y-2">
            <legend className="sr-only">Acquisition parameters</legend>
            <div className="profile-group space-y-2.5">
              <Label>Acquisition profile</Label>
              <ToggleGroup
                type="single"
                variant="outline"
                className="segment profiles w-full"
                aria-label="Acquisition profile"
                value={ui.draft.profile}
                onValueChange={(value) =>
                  value &&
                  void adapter.dispatch({
                    type: "draft",
                    value: { profile: value as Profile },
                  })
                }
              >
                <ToggleGroupItem
                  className="flex-1 text-xs"
                  value="precision"
                  disabled={disabled}
                >
                  <Plate
                    id="profile"
                    active={ui.draft.profile === "precision"}
                  />
                  Precision
                </ToggleGroupItem>
                <ToggleGroupItem
                  className="flex-1 text-xs"
                  value="balanced"
                  disabled={disabled}
                >
                  <Plate
                    id="profile"
                    active={ui.draft.profile === "balanced"}
                  />
                  Balanced
                </ToggleGroupItem>
                <ToggleGroupItem
                  className="flex-1 text-xs"
                  value="fast"
                  disabled={disabled}
                >
                  <Plate id="profile" active={ui.draft.profile === "fast"} />
                  Fast
                </ToggleGroupItem>
              </ToggleGroup>
              <p className="text-[11px] text-muted-foreground">
                Prioritize accuracy, throughput, or both.
              </p>
            </div>
            <Separator />
            {adapter.parameterSpecs.map((spec) =>
              s.theme === "obsidian" ? (
                <CrystalSlider
                  key={spec.key}
                  spec={spec}
                  value={ui.draft[spec.key]}
                  disabled={
                    disabled ||
                    (spec.key === "exposure" && ui.draft.autoExposure)
                  }
                />
              ) : (
                <div key={spec.key} className="parameter space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`${spec.key}-number`}>{spec.label}</Label>
                    <span className="data-font text-[10px] text-muted-foreground">
                      {spec.min}–{spec.max} {spec.unit}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <PrecisionSlider
                      spec={spec}
                      value={ui.draft[spec.key]}
                      disabled={
                        disabled ||
                        (spec.key === "exposure" && ui.draft.autoExposure)
                      }
                    />
                    <div className="parameter-value">
                      <Input
                        id={`${spec.key}-number`}
                        className="data-font h-8 w-16 shrink-0 text-right text-xs"
                        type="number"
                        min={spec.min}
                        max={spec.max}
                        step={spec.step}
                        required
                        disabled={
                          disabled ||
                          (spec.key === "exposure" && ui.draft.autoExposure)
                        }
                        value={
                          Number.isNaN(ui.draft[spec.key])
                            ? ""
                            : ui.draft[spec.key]
                        }
                        onChange={(event) =>
                          void adapter.dispatch({
                            type: "draft",
                            value: {
                              [spec.key]:
                                event.target.value === ""
                                  ? NaN
                                  : Number(event.target.value),
                            },
                          })
                        }
                      />
                      <span className="parameter-reading" aria-hidden>
                        <AnimatedNumber
                          value={
                            Number.isFinite(ui.draft[spec.key])
                              ? String(ui.draft[spec.key])
                              : ""
                          }
                        />
                      </span>
                    </div>
                  </div>
                </div>
              ),
            )}
            <Separator />
            {(
              [
                [
                  "autoExposure",
                  "Auto exposure",
                  "Adjust exposure to available light.",
                ],
                [
                  "stabilization",
                  "Stabilization",
                  "Compensate for sensor movement.",
                ],
              ] as const
            ).map(([key, label, description]) => (
              <div
                className="switch-row flex items-center justify-between gap-3"
                key={key}
              >
                <div>
                  <Label htmlFor={key}>{label}</Label>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {description}
                  </p>
                </div>
                <Switch
                  id={key}
                  checked={ui.draft[key]}
                  disabled={disabled}
                  onCheckedChange={(value) =>
                    void adapter.dispatch({
                      type: "draft",
                      value: { [key]: value },
                    })
                  }
                />
              </div>
            ))}
            {ui.error && (
              <p className="text-xs text-destructive" role="alert">
                {ui.error}
              </p>
            )}
            <div className="space-y-2">
              <Button
                className="apply crystal crystal-btn w-full"
                variant="secondary"
                type="submit"
                aria-keyshortcuts="Control+Enter Meta+Enter"
              >
                <span
                  className="key-led"
                  aria-hidden
                  data-on={dirty || ui.pending === "apply"}
                />
                {ui.pending === "apply" ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Check />
                )}
                Apply parameters
                <span
                  aria-hidden
                  className="ml-auto text-[10px] text-muted-foreground"
                >
                  ⌘ ↵
                </span>
              </Button>
              <div
                className="flex h-5 items-center justify-between text-[10px] text-muted-foreground"
                role="status"
              >
                <span className="data-font">
                  {dirty ? "Unapplied changes" : "Parameters synchronized"}
                </span>
                {dirty && (
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    className="h-5 px-1 text-[10px]"
                    onClick={() => void adapter.dispatch({ type: "discard" })}
                  >
                    Discard
                  </Button>
                )}
              </div>
            </div>
          </fieldset>
        </form>
        <Separator className="my-4" />
        <div className="safeguards space-y-2">
          <h3 className="text-xs font-medium">Session safeguards</h3>
          <p className="text-[11px] text-muted-foreground">
            Interrupts the current acquisition.
          </p>
          <div className="grid grid-cols-[80px_minmax(0,1fr)] gap-2">
            <Button
              variant="outline"
              className="crystal-btn"
              size="sm"
              disabled={disabled}
              onClick={() =>
                void adapter.dispatch({ type: "confirm", value: "reset" })
              }
            >
              <RotateCcw />
              Reset
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="emergency-button crystal-btn text-destructive hover:text-destructive"
              disabled={disabled || s.run === "halted"}
              onClick={() =>
                void adapter.dispatch({ type: "confirm", value: "emergency" })
              }
            >
              <OctagonX />
              Emergency stop
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Simulation only. No hardware safety interlock.
          </p>
        </div>
      </div>
    </div>
  );
}

function PrecisionSlider({
  spec,
  value,
  disabled,
}: {
  spec: ParameterSpec;
  value: number;
  disabled: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const reduce = useReducedMotion();
  const { min, max, step, unit, label, key } = spec;
  const current = Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : min;
  const ratio = (current - min) / (max - min);
  useEffect(() => {
    if (!dragging) return;
    const end = () => setDragging(false);
    if (disabled) end();
    window.addEventListener("blur", end);
    window.addEventListener("pointerup", end, true);
    window.addEventListener("pointercancel", end, true);
    return () => {
      window.removeEventListener("blur", end);
      window.removeEventListener("pointerup", end, true);
      window.removeEventListener("pointercancel", end, true);
    };
  }, [dragging, disabled]);
  return (
    <div
      className="precision-slider"
      onPointerDownCapture={(event) => {
        if (!disabled && event.isPrimary && event.button === 0)
          setDragging(true);
      }}
      onLostPointerCapture={() => setDragging(false)}
    >
      <Slider
        aria-label={label + " slider"}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={[current]}
        onValueChange={([next]) =>
          void adapter.dispatch({
            type: "draft",
            value: { [key]: next },
            source: "slider",
          })
        }
      />
      <div className="ruler" aria-hidden>
        {Array.from({ length: 21 }, (_, i) => (
          <i key={i} />
        ))}
        <div
          className="value-anchor"
          style={{ left: "max(var(--edge-clearance)," + ratio * 100 + "%)" }}
        >
          <AnimatePresence>
            {dragging && !disabled && (
              <motion.span
                className="value-lens crystal data-font"
                data-start={ratio < 0.58}
                initial={{ opacity: 0, y: reduce ? 0 : 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: reduce ? 0 : 3 }}
                transition={{ duration: reduce ? 0 : 0.13, ease: "easeOut" }}
              >
                {current}
                <small>{unit}</small>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
