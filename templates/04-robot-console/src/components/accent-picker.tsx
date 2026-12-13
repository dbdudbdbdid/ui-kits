import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { adapter } from "@/services/adapter";
import type { Snapshot } from "@/services/contracts";

export function AccentPicker({ snapshot: s }: { snapshot: Snapshot }) {
  const selected = adapter.accentPresets.find((p) => p.value === s.accent)!;
  const preview = adapter.accentPresets.find(
    (p) => p.value === (s.ui.previewAccent ?? s.accent),
  )!;
  return (
    <Popover
      onOpenChange={(open) => {
        if (!open)
          void adapter.dispatch({ type: "preview-accent", value: null });
      }}
    >
      <PopoverTrigger asChild>
        <SidebarMenuButton
          aria-label={`Accent presets: ${selected.label}`}
          tooltip="Accent presets"
        >
          <span className="flex size-4 shrink-0 items-center justify-center">
            <span
              className="size-2.5 rounded-full border border-foreground/10"
              style={{ backgroundColor: selected[s.theme] }}
            />
          </span>
          <span>Accent color</span>
        </SidebarMenuButton>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="end"
        className="w-auto p-3"
        aria-label="Accent presets"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement)
            .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
            ?.focus();
        }}
      >
        <p className="mb-2 flex items-center justify-between gap-4 text-xs font-medium">
          Accent color{" "}
          <span className="text-[10px] text-muted-foreground">
            {preview.label}
          </span>
        </p>
        <div
          className="flex gap-1"
          role="group"
          aria-label="Color presets"
          onMouseLeave={() =>
            void adapter.dispatch({ type: "preview-accent", value: null })
          }
        >
          {adapter.accentPresets.map((p) => (
            <Button
              key={p.value}
              variant="ghost"
              size="icon"
              aria-label={`Use ${p.label} accent`}
              aria-pressed={s.accent === p.value}
              className="h-9 w-9 rounded-md data-[selected=true]:bg-muted"
              data-selected={s.accent === p.value}
              onMouseEnter={() =>
                void adapter.dispatch({
                  type: "preview-accent",
                  value: p.value,
                })
              }
              onFocus={() =>
                void adapter.dispatch({
                  type: "preview-accent",
                  value: p.value,
                })
              }
              onBlur={() =>
                void adapter.dispatch({
                  type: "preview-accent",
                  value: null,
                })
              }
              onClick={() =>
                void adapter.dispatch({ type: "accent", value: p.value })
              }
            >
              <span
                className="size-3 rounded-full border border-foreground/10"
                style={{ backgroundColor: p[s.theme] }}
              />
            </Button>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">
          Hover to preview · click to save
        </p>
      </PopoverContent>
    </Popover>
  );
}
