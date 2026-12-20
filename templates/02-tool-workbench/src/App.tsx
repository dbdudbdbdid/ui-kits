import {
  Suspense,
  lazy,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { MotionConfig, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock3,
  History,
  Loader2,
  Play,
  Settings2,
  Workflow,
  Square,
  FileJson,
  PanelsTopLeft,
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
  useSidebar,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemePicker, Plate, feel } from "@/components/workbench/transitions";
import { CrystalSlider } from "@/components/CrystalSlider";
import { useIsMobile } from "@/hooks/use-mobile";
import { adapter } from "@/services/adapter";
import type { Mode, Snapshot } from "@/services/contracts";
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

function Navigation({ ui, inert }: { ui: Snapshot["ui"]; inert: boolean }) {
  const { setOpenMobile, isMobile } = useSidebar();
  const current = ui.historyOpen
    ? "history"
    : ui.advancedOpen
      ? "advanced"
      : "workspace";
  const edit = (id: string) => {
    if (isMobile) setOpenMobile(false);
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  };
  return (
    <Sidebar inert={inert} collapsible="icon" className="crystal-module">
      <SidebarHeader className="h-14 justify-center border-b">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="Field workbench"
              aria-label="Field workbench"
              onClick={() => edit("task-name")}
            >
              <div className="flex size-7 items-center justify-center rounded-lg bg-sidebar-accent">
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
              {[
                {
                  id: "workspace",
                  label: "Task workspace",
                  Icon: PanelsTopLeft,
                  action: () => {
                    void adapter.dispatch({
                      type: "toggle",
                      key: "advancedOpen",
                      value: false,
                    });
                    edit("task-input");
                  },
                },
                {
                  id: "advanced",
                  label: "Advanced options",
                  Icon: Settings2,
                  action: () => {
                    if (isMobile) setOpenMobile(false);
                    void adapter.dispatch({
                      type: "toggle",
                      key: "advancedOpen",
                      value: !ui.advancedOpen,
                    });
                    requestAnimationFrame(() =>
                      document
                        .getElementById("options-toggle")
                        ?.scrollIntoView({ block: "nearest" }),
                    );
                  },
                },
                {
                  id: "history",
                  label: "Run history",
                  Icon: History,
                  action: () => {
                    if (isMobile) setOpenMobile(false);
                    void adapter.dispatch({
                      type: "toggle",
                      key: "historyOpen",
                      value: true,
                    });
                  },
                },
              ].map(({ id, label, Icon, action }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton
                    className="nav-item"
                    tooltip={label}
                    aria-label={label}
                    isActive={current === id}
                    aria-current={current === id ? "true" : undefined}
                    onClick={action}
                  >
                    <Plate id="navigation" active={current === id} />
                    <Icon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}

export default function App() {
  const s = useSyncExternalStore(adapter.subscribe, adapter.getSnapshot),
    mobile = useIsMobile();
  const { config: c, ui } = s,
    busy = s.status === "running";
  const reduce = useReducedMotion();
  const [modeOpen, setModeOpen] = useState(false);
  const [popupHost, setPopupHost] = useState<HTMLDivElement | null>(null);
  const historyButton = useRef<HTMLButtonElement>(null);
  const openedFrom = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.themePack = s.theme;
    root.classList.toggle("dark", s.theme === "obsidian");
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        { obsidian: "#080A0F", editorial: "#F4F2EC", swiss: "#EAEAE6" }[
          s.theme
        ],
      );
  }, [s.theme]);
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key === "Enter" &&
        !event.repeat &&
        !event.isComposing &&
        !document.querySelector(
          '[role="dialog"][data-state="open"],[role="listbox"][data-state="open"]',
        )
      ) {
        event.preventDefault();
        void adapter.dispatch({ type: "run" });
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  useEffect(() => {
    if (!s.errorField) return;
    const id = {
      name: "task-name",
      input: "task-input",
      limit: "record-limit",
    }[s.errorField];
    document.getElementById(id)?.focus();
  }, [s.errorField]);
  return (
    <MotionConfig
      reducedMotion="user"
      transition={reduce ? { duration: 0 } : feel[s.theme]}
    >
      <TooltipProvider>
        <a
          inert={modeOpen}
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
          className="console h-svh min-h-0 overflow-hidden"
        >
          {s.theme === "obsidian" && (
            <div
              className="smoked-stage pointer-events-none"
              aria-hidden="true"
            />
          )}
          <Navigation ui={ui} inert={modeOpen} />
          <SidebarInset className="console-body h-svh min-h-0 overflow-hidden">
            {/* Keep the page name available when Radix isolates the modal listbox.
                Its portal belongs to the main landmark, outside the inert form. */}
            <h1 className="sr-only" data-radix-aria-hidden-exclude="">
              Tool workbench
            </h1>
            <div ref={setPopupHost} className="contents" />
            <header inert={modeOpen} className="console-header crystal-module">
              <div className="header-brand">
                <SidebarTrigger />
                <span className="console-title" aria-hidden="true">
                  Tool workbench
                </span>
              </div>
              <ThemePicker value={s.theme} />
              <div className="header-actions ml-auto flex items-center">
                <span
                  className="run-status data-font"
                  role="status"
                  data-state={s.status}
                >
                  <i aria-hidden />
                  {s.status}
                </span>
                <Button
                  ref={historyButton}
                  variant="outline"
                  size="sm"
                  aria-label="Open run history"
                  className="crystal crystal-btn"
                  onClick={() =>
                    void adapter.dispatch({
                      type: "toggle",
                      key: "historyOpen",
                      value: true,
                    })
                  }
                >
                  <History />
                  History
                </Button>
              </div>
            </header>
            <div
              inert={modeOpen}
              id="workspace"
              tabIndex={-1}
              className="min-h-0 flex-1 overflow-auto md:overflow-hidden"
            >
              <ResizablePanelGroup
                orientation={mobile ? "vertical" : "horizontal"}
                className="workbench-panes"
              >
                <ResizablePanel
                  id="task-configuration"
                  defaultSize={mobile ? "50%" : "36%"}
                  minSize={mobile ? 710 : 305}
                  maxSize={mobile ? undefined : 660}
                  className="min-w-0"
                >
                  <form
                    className="panel crystal-module task-form"
                    noValidate
                    onSubmit={(event) => {
                      event.preventDefault();
                      void adapter.dispatch({ type: "run" });
                    }}
                  >
                    <div className="module-heading">
                      <h2>Task configuration</h2>
                      <Badge
                        variant="outline"
                        className="data-font text-[10px]"
                      >
                        <FileJson /> JSON
                      </Badge>
                    </div>
                    <fieldset disabled={busy} className="configuration">
                      <legend className="sr-only">Task configuration</legend>
                      <div className="input-pair">
                        <div className="space-y-2">
                          <Label htmlFor="task-name" className="text-xs">
                            Task name
                          </Label>
                          <Input
                            id="task-name"
                            aria-invalid={s.errorField === "name"}
                            aria-describedby={
                              s.errorField === "name"
                                ? "input-error"
                                : undefined
                            }
                            className="task-field data-font"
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
                            open={modeOpen}
                            onOpenChange={setModeOpen}
                            disabled={busy}
                            value={c.mode}
                            onValueChange={(value) =>
                              void adapter.dispatch({
                                type: "config",
                                value: { mode: value as Mode },
                              })
                            }
                          >
                            <SelectTrigger
                              id="task-mode"
                              className="task-field data-font w-full"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent
                              aria-label="Processing mode"
                              container={popupHost}
                            >
                              {adapter.modes.map((mode) => (
                                <SelectItem key={mode.value} value={mode.value}>
                                  {mode.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <p className="mode-description text-muted-foreground">
                        {
                          adapter.modes.find((m) => m.value === c.mode)
                            ?.description
                        }
                      </p>
                      <div className="payload flex min-h-0 flex-1 flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="task-input">Event payload</Label>
                          <span className="data-font text-[11px] text-muted-foreground">
                            {c.input.split("\n").length} lines
                          </span>
                        </div>
                        <Textarea
                          id="task-input"
                          name="task-input"
                          spellCheck={false}
                          autoComplete="off"
                          value={c.input}
                          aria-invalid={s.errorField === "input"}
                          aria-describedby={
                            s.errorField === "input"
                              ? "input-error"
                              : "input-help"
                          }
                          onChange={(e) =>
                            void adapter.dispatch({
                              type: "config",
                              value: { input: e.target.value },
                            })
                          }
                          className="task-field data-font payload-editor"
                        />

                        <p
                          id="input-help"
                          className="text-[11px] text-muted-foreground"
                        >
                          Each record needs id, event, amount and currency.
                        </p>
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
                            id="options-toggle"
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
                        <CollapsibleContent className="options-content">
                          <div className="flex items-center justify-between gap-3">
                            <Label htmlFor="trim-fields" className="text-xs">
                              Trim string whitespace
                            </Label>
                            <Switch
                              id="trim-fields"
                              disabled={busy}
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
                              disabled={busy}
                              checked={c.requireEmail}
                              onCheckedChange={(value) =>
                                void adapter.dispatch({
                                  type: "config",
                                  value: { requireEmail: value },
                                })
                              }
                            />
                          </div>

                          <div className="parameter">
                            <CrystalSlider
                              glass={s.theme === "obsidian"}
                              disabled={busy}
                              value={c.limit}
                              range={adapter.recordLimit}
                              onChange={(limit) =>
                                void adapter.dispatch({
                                  type: "config",
                                  value: { limit },
                                })
                              }
                            >
                              <Input
                                id="record-limit"
                                name="record-limit"
                                type="number"
                                inputMode="numeric"
                                autoComplete="off"
                                {...adapter.recordLimit}
                                className="data-font limit-input"
                                value={Number.isFinite(c.limit) ? c.limit : ""}
                                onChange={(e) =>
                                  void adapter.dispatch({
                                    type: "config",
                                    value: { limit: e.target.valueAsNumber },
                                  })
                                }
                                aria-invalid={s.errorField === "limit"}
                                aria-describedby={
                                  s.errorField === "limit"
                                    ? "input-error"
                                    : undefined
                                }
                              />
                            </CrystalSlider>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    </fieldset>
                    {s.error && (
                      <p
                        id="input-error"
                        role="alert"
                        className="text-xs semantic-negative"
                      >
                        {s.error}
                      </p>
                    )}
                    <div className="form-actions">
                      {busy ? (
                        <Button
                          type="button"
                          className="acquire crystal crystal-btn w-full"
                          onClick={(e) => {
                            e.preventDefault();
                            void adapter.dispatch({ type: "cancel" });
                          }}
                        >
                          <span
                            aria-hidden
                            className="key-led"
                            data-on="true"
                          />
                          <Square className="size-3 fill-current" />
                          Cancel execution
                        </Button>
                      ) : (
                        <Button
                          type="submit"
                          className="acquire apply crystal crystal-btn w-full"
                          aria-keyshortcuts="Control+Enter Meta+Enter"
                        >
                          <span
                            className="key-led"
                            aria-hidden
                            data-on="false"
                          />
                          <Play className="size-3 fill-current" />
                          Run task
                          <kbd className="data-font ml-auto">
                            {/Mac|iPhone|iPad/.test(navigator.platform)
                              ? "⌘"
                              : "Ctrl"}{" "}
                            + Enter
                          </kbd>
                        </Button>
                      )}
                    </div>
                  </form>
                </ResizablePanel>
                <ResizableHandle withHandle />
                <ResizablePanel
                  id="task-output"
                  defaultSize={mobile ? "50%" : "64%"}
                  minSize={mobile ? 570 : 340}
                  className="min-w-0"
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
            <footer className="status-footer flex h-7 shrink-0 items-center gap-3 text-muted-foreground">
              <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
                <Check className="size-3" />
                Local processor
              </span>
              <span
                className="min-w-0 flex-1 truncate data-font"
                role="status"
                aria-live="polite"
                title={s.notice}
              >
                {s.notice || "Ready to process event batches"}
              </span>
              <span className="data-font shrink-0">
                {s.history.length} saved{" "}
                {s.history.length === 1 ? "run" : "runs"}
              </span>
            </footer>
          </SidebarInset>
          <Sheet
            open={ui.historyOpen}
            onOpenChange={(value) =>
              void adapter.dispatch({
                type: "toggle",
                key: "historyOpen",
                value,
              })
            }
          >
            <SheetContent
              className="history-sheet panel crystal-module w-full sm:max-w-md"
              onOpenAutoFocus={() => {
                const trigger = document.activeElement;
                openedFrom.current =
                  trigger instanceof HTMLButtonElement ? trigger : null;
              }}
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                (openedFrom.current?.isConnected
                  ? openedFrom.current
                  : historyButton.current
                )?.focus();
              }}
            >
              <SheetHeader>
                <SheetTitle>Run history</SheetTitle>
                <SheetDescription>
                  Restore inputs and results from completed runs in this
                  session.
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
                      className="history-item h-auto w-full justify-start gap-3 p-4 text-left"
                      onClick={() =>
                        void adapter.dispatch({ type: "restore", id: item.id })
                      }
                    >
                      <Clock3 className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="data-font block truncate text-xs font-medium">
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
    </MotionConfig>
  );
}
