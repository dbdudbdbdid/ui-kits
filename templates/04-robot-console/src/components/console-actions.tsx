import {
  Check,
  Layers3,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Search,
} from "lucide-react";
import { Button } from "./ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "./ui/popover";
import { SidebarMenuButton } from "./ui/sidebar";
import { dispatch, input, adapter } from "@/services/adapter";
import { packs, packKeys } from "@/services/console";
import type { Snapshot } from "@/services/contracts";

export function PackPicker({ s }: { s: Snapshot }) {
  const clear = () => dispatch({ type: "preview-pack", value: null });
  return (
    <Popover
      onOpenChange={(v) => {
        if (!v) clear();
      }}
    >
      <PopoverTrigger asChild>
        <SidebarMenuButton aria-label="Theme packs" tooltip="Theme packs">
          <Layers3 />
          <span>{packs[s.pack].name}</span>
        </SidebarMenuButton>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="end"
        className="w-[224px] p-1.5"
        aria-label="Theme packs"
        onMouseLeave={clear}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement)
            .querySelector<HTMLButtonElement>("[aria-pressed=true]")
            ?.focus();
        }}
      >
        <p className="px-2.5 py-2 text-xs font-medium text-muted-foreground">
          Theme packs
        </p>
        {packKeys.map((value) => (
          <Button
            key={value}
            variant="ghost"
            className="flex h-14 w-full justify-start gap-3 px-2 text-left normal-case"
            aria-pressed={s.pack === value}
            onMouseEnter={() => dispatch({ type: "preview-pack", value })}
            onFocus={() => dispatch({ type: "preview-pack", value })}
            onBlur={clear}
            onClick={() => dispatch({ type: "pack", value })}
          >
            <span aria-hidden className={"pack-sample " + value}>
              <i />
              <i />
            </span>
            <span className="flex flex-col gap-1 text-xs">
              {packs[value].name}{" "}
              <span className="text-[11px] font-normal text-muted-foreground">
                {packs[value].caption}
              </span>
            </span>
            {s.pack === value && <Check className="ml-auto" />}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
export function showcase() {
  input.release();
  const entering = !adapter.getSnapshot().ui.showcase;
  dispatch({ type: "showcase" });
  if (
    entering &&
    adapter.getSnapshot().ui.showcase &&
    !document.fullscreenElement
  ) {
    void document.documentElement.requestFullscreen?.().catch(() => {});
  } else if (!entering && document.fullscreenElement)
    void document.exitFullscreen().catch(() => {});
}
export function TopActions({ s }: { s: Snapshot }) {
  return (
    <div className="top-actions flex items-center gap-1">
      <Button
        aria-label="Command menu ⌘K"
        title="Command menu (Ctrl / ⌘ K)"
        aria-keyshortcuts="Control+k Meta+k"
        className="h-7 rounded-full px-2 text-xs"
        variant="outline"
        size="sm"
        onClick={() => dispatch({ type: "commands", value: true })}
      >
        <Search className="size-3.5" />
        <kbd className="data-font text-[11px]">⌘K</kbd>
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        title={s.ui.sound ? "Mute sounds" : "Enable sounds"}
        aria-label="Mechanical sounds"
        aria-pressed={s.ui.sound}
        onClick={() => dispatch({ type: "sound" })}
      >
        {s.ui.sound ? <Volume2 /> : <VolumeX />}
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        title="Showcase (F)"
        aria-label="Enter Showcase"
        aria-keyshortcuts="f"
        onClick={showcase}
      >
        <Maximize2 />
      </Button>
    </div>
  );
}
export function ShowStatus({ s }: { s: Snapshot }) {
  return (
    <div className="show-status viewport-tools flex items-center gap-2 border bg-card px-3 py-1 text-xs shadow-sm">
      <span
        className={
          "size-1.5 shrink-0 rounded-full " +
          (s.estop.latched || s.connection !== "Online"
            ? "bg-[var(--status-offline)]"
            : "bg-[var(--status-online)]")
        }
      />
      <span className="truncate data-font">
        {s.estop.latched ? "E-STOP" : s.host}
      </span>
      <span className="truncate text-muted-foreground">
        {s.protocol} · {s.connection}
      </span>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Exit Showcase"
        title="Exit Showcase (F)"
        onClick={showcase}
      >
        <Minimize2 />
      </Button>
    </div>
  );
}
