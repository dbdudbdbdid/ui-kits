import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react";
import { usePanelRef } from "react-resizable-panels";
import { Play, Square, Loader2, Moon, BookOpen, Columns3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { adapter } from "@/services/adapter";
import type { ThemePack, Snapshot } from "@/services/contracts";

export const packs = [
  { value: "obsidian", label: "Liquid Glass", icon: Moon },
  { value: "editorial", label: "Editorial", icon: BookOpen },
  { value: "swiss", label: "Swiss", icon: Columns3 },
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

export function AcquisitionButton({ snapshot: s }: { snapshot: Snapshot }) {
  const busy = !!s.ui.pending;
  const working = [
    "toggle",
    "connect",
    "disconnect",
    "emergency",
    "reset",
  ].includes(s.ui.pending);
  const running = s.run === "running";
  const label = working
    ? "Working…"
    : s.connection !== "connected"
      ? "Reconnect"
      : s.run === "halted"
        ? "Reset required"
        : running
          ? "Stop acquisition"
          : "Start acquisition";
  const Icon = working ? Loader2 : running ? Square : Play;
  const reduce = useReducedMotion();
  const offset = reduce || s.theme === "swiss" ? 0 : 8;
  return (
    <Button
      size="sm"
      className="acquire crystal crystal-btn"
      data-running={running && s.connection === "connected"}
      aria-keyshortcuts="Space"
      disabled={busy || s.run === "halted"}
      onClick={() =>
        void adapter.dispatch({ type: "command", value: "toggle" })
      }
    >
      <span
        aria-hidden
        className="key-led"
        data-on={running && s.connection === "connected"}
      />
      <span className="action-roll">
        <AnimatePresence initial={false}>
          <motion.span
            key={label}
            className="action-phase"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.12 }}
          >
            <motion.span
              initial={{ rotate: offset * -3 }}
              animate={{ rotate: 0 }}
              exit={{ rotate: offset * 3 }}
            >
              <Icon className={working ? "animate-spin" : "fill-current"} />
            </motion.span>
            <motion.span
              initial={{ y: offset }}
              animate={{ y: 0 }}
              exit={{ y: -offset }}
            >
              {label}
            </motion.span>
          </motion.span>
        </AnimatePresence>
      </span>
      <kbd className="data-font">Space</kbd>
    </Button>
  );
}

// Drive the actual panel size. The separator stays draggable and the chart
// receives the same ResizeObserver layout as it would during a manual resize.
export function useTerminalDrawer(
  open: boolean,
  design: ThemePack,
  mobile: boolean,
) {
  const panelRef = usePanelRef();
  const minimum = mobile ? 200 : 154;
  const reduce = useReducedMotion();
  const height = useRef(0);
  const lastOpen = useRef(open);
  const [settled, setSettled] = useState(open);
  const changing = settled !== open;
  const transition = useRef(feel[design]);
  useLayoutEffect(() => {
    transition.current = feel[design];
  }, [design]);
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel || (lastOpen.current === open && !changing)) return;
    const from = panel.getSize().inPixels;
    if (!open && settled && lastOpen.current && from > 130)
      height.current = from;
    lastOpen.current = open;
    const to = open ? Math.max(minimum, height.current) : 44;
    const resize = (px: number) => panel.resize(px + "px");
    if (reduce) {
      resize(to);
      setSettled(open);
      return;
    }
    const controls = animate(from, to, {
      ...transition.current,
      onUpdate: resize,
      onComplete: () => {
        resize(to);
        setSettled(open);
      },
    });
    return () => controls.stop();
  }, [open, reduce, panelRef, changing, minimum, settled]);
  return {
    panelRef,
    minSize: open && !changing ? minimum : 44,
    maxSize: !open && !changing ? 44 : "45%",
  };
}
