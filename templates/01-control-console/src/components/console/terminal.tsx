import { motion, useReducedMotion } from "motion/react";
import { Plate } from "./transitions";
import { useEffect, useRef } from "react";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Pause,
  Play,
  Search,
  TerminalSquare,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { adapter } from "@/services/adapter";
import type { Level, Snapshot } from "@/services/contracts";

export function EventTerminal({ snapshot: s }: { snapshot: Snapshot }) {
  const root = useRef<HTMLDivElement>(null);
  const { ui } = s;
  const reduce = useReducedMotion();
  const logs = adapter.filterLogs(s.logs, ui.logFilter);
  useEffect(() => {
    if (ui.follow) {
      const viewport = root.current?.querySelector(
        '[data-slot="scroll-area-viewport"]',
      );
      if (viewport && ui.terminalOpen) {
        const follow = () => {
          viewport.scrollTop = viewport.scrollHeight;
        };
        follow();
        const observer = new ResizeObserver(follow);
        observer.observe(viewport);
        return () => observer.disconnect();
      }
    }
  }, [s.logs, ui.follow, ui.logFilter, ui.terminalOpen]);
  return (
    <section
      className="event panel crystal-module flex h-full min-h-0 flex-col bg-card"
      aria-label="Event terminal"
    >
      <div className="event-header flex h-10 shrink-0 items-center justify-between border-b px-4">
        <Button
          size="sm"
          variant="ghost"
          className="-ml-2 gap-2 text-xs"
          aria-expanded={ui.terminalOpen}
          aria-controls="terminal-body"
          onClick={() =>
            void adapter.dispatch({ type: "toggle", key: "terminalOpen" })
          }
        >
          <TerminalSquare className="size-3.5" />
          <span className="event-title">Event terminal</span>
          <Badge variant="secondary" className="data-font px-1.5 text-[10px]">
            {s.logs.length}
          </Badge>
          <span className="text-[10px] text-foreground/80" aria-hidden>
            ⌘ J
          </span>
          {ui.terminalOpen ? <ChevronDown /> : <ChevronUp />}
        </Button>
      </div>
      <motion.div
        id="terminal-body"
        inert={!ui.terminalOpen}
        initial={false}
        animate={{ opacity: ui.terminalOpen ? 1 : 0 }}
        transition={{ duration: reduce ? 0 : s.theme === "swiss" ? 0.1 : 0.18 }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="event-tools flex shrink-0 flex-wrap items-center gap-3 border-b bg-muted/20 px-4 py-1.5">
          <ToggleGroup
            type="single"
            variant="outline"
            className="segment log-levels"
            aria-label="Event level"
            value={ui.logFilter.level}
            onValueChange={(value) =>
              value &&
              void adapter.dispatch({
                type: "filter",
                value: { level: value as Level | "ALL" },
              })
            }
          >
            {["ALL", "INFO", "WARN", "ERROR"].map((level) => (
              <ToggleGroupItem
                value={level}
                className="data-font px-2 text-[10px]"
                key={level}
              >
                <Plate id="level" active={ui.logFilter.level === level} />
                {level}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="relative min-w-24 flex-1">
            <Search className="pointer-events-none absolute top-2 left-2 size-3 text-muted-foreground" />
            <Input
              className="h-7 border-transparent bg-transparent! pl-7 text-xs shadow-none"
              name="log-search"
              aria-label="Filter events"
              placeholder="Filter events…"
              value={ui.logFilter.query}
              onChange={(event) =>
                void adapter.dispatch({
                  type: "filter",
                  value: { query: event.target.value },
                })
              }
            />
          </div>
          <div className="log-actions ml-auto flex gap-1">
            {[
              {
                label: ui.follow ? "Pause auto-scroll" : "Resume auto-scroll",
                icon: ui.follow ? Pause : Play,
                action: () =>
                  adapter.dispatch({ type: "toggle", key: "follow" }),
                disabled: false,
              },
              {
                label: "Copy filtered events",
                icon: Copy,
                action: () =>
                  adapter.dispatch({ type: "command", value: "copy" }),
                disabled: !!ui.pending || !logs.length,
              },
              {
                label: "Clear event history",
                icon: Trash2,
                action: () =>
                  adapter.dispatch({ type: "confirm", value: "clear" }),
                disabled: !!ui.pending || !s.logs.length,
              },
            ].map(({ label, icon: Icon, action, disabled }) => (
              <Tooltip key={label}>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="crystal-btn"
                    aria-label={label}
                    disabled={disabled}
                    onClick={() => void action()}
                  >
                    <Icon className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            ))}
          </div>
        </div>
        <ScrollArea
          ref={root}
          className="min-h-0 flex-1"
          aria-label="Event history"
          tabIndex={0}
        >
          <div className="rows data-font space-y-0.5 px-4 pt-2 pb-2 text-[11px] leading-5">
            {logs.length ? (
              logs.map((log) => (
                <div
                  className="grid grid-cols-[64px_42px_minmax(0,1fr)] gap-3 sm:grid-cols-[64px_42px_90px_minmax(0,1fr)]"
                  key={log.id}
                  data-log-row
                >
                  <time
                    className="text-muted-foreground"
                    dateTime={new Date(log.timestamp).toISOString()}
                  >
                    {new Intl.DateTimeFormat("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      hour12: false,
                    }).format(log.timestamp)}
                  </time>
                  <span className={`log-badge log-${log.level.toLowerCase()}`}>
                    {log.level}
                  </span>
                  <span className="hidden truncate text-muted-foreground sm:block">
                    {log.source}
                  </span>
                  <span className="min-w-0 break-words">{log.message}</span>
                </div>
              ))
            ) : (
              <p className="py-4 text-muted-foreground">
                {s.logs.length
                  ? "No matching events. Change the level or keyword."
                  : "History cleared. New events will appear here."}
              </p>
            )}
          </div>
        </ScrollArea>
        <div className="data-font flex h-6 shrink-0 items-center justify-between border-t px-4 text-[10px] text-muted-foreground">
          <span>
            {logs.length} / {s.logs.length} events
          </span>
          <span>{ui.follow ? "Following" : "Scroll paused"} · 250 max</span>
        </div>
      </motion.div>
    </section>
  );
}
