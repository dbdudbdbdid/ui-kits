import { Suspense, lazy, useEffect, useSyncExternalStore } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  History,
  Loader2,
  Moon,
  Play,
  Settings2,
  Sun,
  Workflow,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  ResizablePanel,
  ResizablePanelGroup,
  ResizableHandle,
} from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AccentPicker } from "@/components/accent-picker";
import { useIsMobile } from "@/hooks/use-mobile";
import { adapter } from "@/services/adapter";
import type { Mode } from "@/services/contracts";
const Output = lazy(() =>
  import("@/components/workbench/output").then((module) => ({
    default: module.Output,
  })),
);
const date = (value: number) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);

export default function App() {
  const s = useSyncExternalStore(adapter.subscribe, adapter.getSnapshot),
    mobile = useIsMobile();
  const { config: c, ui } = s,
    busy = s.status === "running";
  useEffect(() => {
    document.documentElement.classList.toggle("dark", s.theme === "dark");
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", s.theme === "dark" ? "#09090b" : "#ffffff");
  }, [s.theme]);
  useEffect(() => {
    document.documentElement.dataset.accent = ui.previewAccent ?? s.accent;
  }, [s.accent, ui.previewAccent]);
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key === "Enter" &&
        !event.repeat &&
        !event.isComposing &&
        !document.querySelector('[role="dialog"][data-state="open"]')
      ) {
        event.preventDefault();
        void adapter.dispatch({ type: "run" });
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  useEffect(() => {
    if (s.error)
      document
        .getElementById(
          s.error.startsWith("Enter a task name") ? "task-name" : "task-input",
        )
        ?.focus();
  }, [s.error]);
  return (
    <TooltipProvider>
      <a
        href="#workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:p-3"
      >
        Skip to workspace
      </a>
      <SidebarProvider
        open={ui.sidebarOpen}
        onOpenChange={(value) =>
          void adapter.dispatch({ type: "toggle", key: "sidebarOpen", value })
        }
        className="h-svh min-h-0 overflow-hidden"
      >
        <Sidebar collapsible="icon">
          <SidebarHeader className="h-14 justify-center border-b">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  size="lg"
                  tooltip="Field workbench"
                  onClick={() => document.getElementById("task-name")?.focus()}
                >
                  <div className="flex aspect-square size-7 items-center justify-center rounded-lg bg-sidebar-accent">
                    <Workflow className="size-4" />
                  </div>
                  <span className="font-semibold">Field workbench</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive
                      tooltip="Task workspace"
                      onClick={() =>
                        document.getElementById("task-input")?.focus()
                      }
                    >
                      <Workflow />
                      <span>Task workspace</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      tooltip="Run history"
                      onClick={() =>
                        void adapter.dispatch({
                          type: "toggle",
                          key: "historyOpen",
                          value: true,
                        })
                      }
                    >
                      <History />
                      <span>Run history</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      tooltip="Advanced options"
                      onClick={() =>
                        void adapter.dispatch({
                          type: "toggle",
                          key: "advancedOpen",
                          value: !ui.advancedOpen,
                        })
                      }
                    >
                      <Settings2 />
                      <span>Advanced options</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={`Switch to ${s.theme === "dark" ? "light" : "dark"} theme`}
                  aria-label={`Switch to ${s.theme === "dark" ? "light" : "dark"} theme`}
                  onClick={() => void adapter.dispatch({ type: "theme" })}
                >
                  {s.theme === "dark" ? <Sun /> : <Moon />}
                  <span>Theme</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <AccentPicker snapshot={s} />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="min-w-0 overflow-hidden">
          <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4">
            <div className="flex min-w-0 items-center gap-3">
              <SidebarTrigger />
              <span className="hidden text-xs text-muted-foreground sm:inline">
                Workspace
              </span>
              <ArrowRight className="hidden size-3 text-muted-foreground sm:block" />
              <span className="truncate text-sm font-semibold">
                Tool workbench
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Badge
                variant="outline"
                className={`data-font text-[10px] ${(busy || s.status === "cancelled") ? "semantic-warning" : s.status === "failed" ? "semantic-negative" : ""}`}
              >
                <span
                  className={`size-1.5 rounded-full ${busy || s.status === "cancelled" ? "bg-[var(--status-connecting)]" : s.status === "failed" ? "bg-[var(--status-offline)]" : "bg-[var(--status-online)]"}`}
                />
                {s.status}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                aria-label="Open run history"
                onClick={() =>
                  void adapter.dispatch({
                    type: "toggle",
                    key: "historyOpen",
                    value: true,
                  })
                }
              >
                <History />
                <span className="hidden sm:inline">History</span>
              </Button>
            </div>
          </header>
          <div
            id="workspace"
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-auto md:overflow-hidden"
          >
            <ResizablePanelGroup
              orientation={mobile ? "vertical" : "horizontal"}
              className="min-h-[1120px] md:min-h-0"
            >
              <ResizablePanel
                id="task-configuration"
                defaultSize="36%"
                minSize={mobile ? 480 : 320}
                maxSize={mobile ? undefined : 640}
                className="min-w-0"
              >
                <ScrollArea className="h-full" aria-label="Task configuration">
                  <form
                    className="flex min-h-full flex-col p-5 lg:p-6"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void adapter.dispatch({ type: "run" });
                    }}
                  >
                    <div className="mb-6">
                      <h1 className="text-base font-semibold tracking-tight">
                        Configure a task
                      </h1>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Validate and normalize structured event batches.
                      </p>
                    </div>
                    <fieldset disabled={busy} className="space-y-5">
                      <div className="space-y-2">
                        <Label htmlFor="task-name" className="text-xs">
                          Task name
                        </Label>
                        <Input
                          id="task-name"
                          name="task-name"
                          value={c.name}
                          maxLength={100}
                          autoComplete="off"
                          onChange={(e) =>
                            void adapter.dispatch({
                              type: "config",
                              value: { name: e.target.value },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="task-mode" className="text-xs">
                          Processing mode
                        </Label>
                        <Select
                          value={c.mode}
                          onValueChange={(value) =>
                            void adapter.dispatch({
                              type: "config",
                              value: { mode: value as Mode },
                            })
                          }
                        >
                          <SelectTrigger id="task-mode" className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {adapter.modes.map((mode) => (
                              <SelectItem key={mode.value} value={mode.value}>
                                {mode.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                          {
                            adapter.modes.find((m) => m.value === c.mode)
                              ?.description
                          }
                        </p>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="task-input" className="text-xs">
                            Event payload
                          </Label>
                          <span className="data-font text-[10px] text-muted-foreground">
                            JSON ARRAY
                          </span>
                        </div>
                        <Textarea
                          id="task-input"
                          name="task-input"
                          spellCheck={false}
                          autoComplete="off"
                          value={c.input}
                          aria-invalid={!!s.error}
                          aria-describedby={
                            s.error ? "input-error" : "input-help"
                          }
                          onChange={(e) =>
                            void adapter.dispatch({
                              type: "config",
                              value: { input: e.target.value },
                            })
                          }
                          className="data-font h-[340px] min-h-[240px] field-sizing-fixed resize-y text-[11px] leading-5 md:text-[11px]"
                        />
                        <p
                          id="input-help"
                          className="text-[11px] text-muted-foreground"
                        >
                          Each event needs an ID, event type, amount and
                          currency.
                        </p>
                        {s.error && (
                          <p
                            id="input-error"
                            className="text-xs leading-relaxed text-destructive"
                            role="alert"
                          >
                            {s.error}
                          </p>
                        )}
                      </div>
                      <Collapsible
                        open={ui.advancedOpen}
                        onOpenChange={(value) =>
                          void adapter.dispatch({
                            type: "toggle",
                            key: "advancedOpen",
                            value,
                          })
                        }
                      >
                        <CollapsibleTrigger asChild>
                          <Button
                            variant="ghost"
                            className="w-full justify-between px-0 text-xs"
                            type="button"
                          >
                            <span className="flex items-center gap-2">
                              <Settings2 className="size-3.5" />
                              Advanced options
                            </span>
                            <ChevronDown
                              className={`size-3.5 ${ui.advancedOpen ? "rotate-180" : ""}`}
                            />
                          </Button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="space-y-4 border-t pt-4">
                          <div className="flex items-center justify-between gap-3">
                            <Label htmlFor="trim-fields" className="text-xs">
                              Trim string whitespace
                            </Label>
                            <Switch
                              id="trim-fields"
                              checked={c.trim}
                              onCheckedChange={(value) =>
                                void adapter.dispatch({
                                  type: "config",
                                  value: { trim: value },
                                })
                              }
                            />
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <Label htmlFor="require-email" className="text-xs">
                              Require a valid email
                            </Label>
                            <Switch
                              id="require-email"
                              checked={c.requireEmail}
                              onCheckedChange={(value) =>
                                void adapter.dispatch({
                                  type: "config",
                                  value: { requireEmail: value },
                                })
                              }
                            />
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <Label htmlFor="record-limit" className="text-xs">
                              Record limit
                            </Label>
                            <Input
                              id="record-limit"
                              name="record-limit"
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={1000}
                              className="data-font w-24"
                              value={c.limit}
                              onChange={(e) =>
                                void adapter.dispatch({
                                  type: "config",
                                  value: { limit: e.target.valueAsNumber },
                                })
                              }
                            />
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    </fieldset>
                    <div className="mt-6 border-t pt-5">
                      {busy ? (
                        <Button
                          type="button"
                          variant="secondary"
                          className="w-full"
                          onClick={(event) => {
                            event.preventDefault();
                            void adapter.dispatch({ type: "cancel" });
                          }}
                        >
                          <X />
                          Cancel execution
                        </Button>
                      ) : (
                        <Button
                          type="submit"
                          className="w-full"
                          aria-keyshortcuts="Control+Enter Meta+Enter"
                        >
                          <Play />
                          Run task
                          <span
                            aria-hidden
                            className="ml-auto data-font text-[10px]"
                          >
                            ⌘ ↵
                          </span>
                        </Button>
                      )}
                      <p className="mt-3 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                        <Check className="size-3" />
                        Local mock processor · No data leaves this browser
                      </p>
                    </div>
                  </form>
                </ScrollArea>
              </ResizablePanel>
              <ResizableHandle withHandle />
              <ResizablePanel
                id="task-output"
                defaultSize="64%"
                minSize={mobile ? 550 : 360}
                className="min-w-0 bg-muted/10"
              >
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center gap-2 text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" />
                      Loading output…
                    </div>
                  }
                >
                  <Output snapshot={s} />
                </Suspense>
              </ResizablePanel>
            </ResizablePanelGroup>
          </div>
          <footer className="flex h-7 shrink-0 items-center gap-3 border-t bg-muted/20 px-4 text-[10px] text-muted-foreground">
            <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
              <Check className="size-3" />
              Local processor
            </span>
            <span
              className="min-w-0 flex-1 truncate"
              role="status"
              aria-live="polite"
              title={s.notice}
            >
              {s.notice || "Ready to process event batches"}
            </span>
            <span className="data-font shrink-0">
              {s.history.length} saved {s.history.length === 1 ? "run" : "runs"}
            </span>
          </footer>
        </SidebarInset>
        <Sheet
          open={ui.historyOpen}
          onOpenChange={(value) =>
            void adapter.dispatch({ type: "toggle", key: "historyOpen", value })
          }
        >
          <SheetContent className="w-full sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Run history</SheetTitle>
              <SheetDescription>
                Restore inputs and results from completed runs in this session.
              </SheetDescription>
            </SheetHeader>
            <ScrollArea
              className="min-h-0 flex-1 px-4 pb-4"
              aria-label="Completed runs"
            >
              <div className="space-y-2">
                {s.history.map((item) => (
                  <Button
                    key={item.id}
                    variant="outline"
                    disabled={busy}
                    className="h-auto w-full justify-start gap-3 p-4 text-left"
                    onClick={() =>
                      void adapter.dispatch({ type: "restore", id: item.id })
                    }
                  >
                    <Clock3 className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">
                        {item.result.name}
                      </span>
                      <span className="mt-1 block data-font text-[10px] text-muted-foreground">
                        {item.id} · {date(item.result.completedAt)}
                      </span>
                      <span className="mt-2 block data-font text-[10px]">
                        {item.result.total} records · {item.result.warnings}{" "}
                        warnings · {item.result.duration} ms
                      </span>
                    </span>
                    <ArrowRight className="size-3.5 shrink-0" />
                  </Button>
                ))}
              </div>
            </ScrollArea>
          </SheetContent>
        </Sheet>
      </SidebarProvider>
    </TooltipProvider>
  );
}
