import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useSyncExternalStore,
} from "react";
import {
  Activity,
  Cable,
  Check,
  Command as CommandIcon,
  Cpu,
  Search,
  Settings2,
  SlidersHorizontal,
  Terminal,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { MotionConfig, useReducedMotion } from "motion/react";
import {
  AcquisitionButton,
  ThemePicker,
  Plate,
  feel,
  useTerminalDrawer,
} from "@/components/console/transitions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import { AnimatedNumber } from "@/components/console/AnimatedNumber";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableRow, TableCell } from "@/components/ui/table";
const ConsoleCommands = lazy(() =>
  import("@/components/console/commands").then((module) => ({
    default: module.ConsoleCommands,
  })),
);
const Monitor = lazy(() =>
  import("@/components/console/monitor").then((module) => ({
    default: module.Monitor,
  })),
);
import { ParametersPanel } from "@/components/console/parameters";
import { EventTerminal } from "@/components/console/terminal";
import { useIsMobile } from "@/hooks/use-mobile";
import { adapter } from "@/services/adapter";
import type { ConsoleAction, Snapshot } from "@/services/contracts";
const dispatch = (action: ConsoleAction) => {
  void adapter.dispatch(action);
};

function ConnectionSettings({ snapshot: s }: { snapshot: Snapshot }) {
  return (
    <section className="settings panel crystal-module h-full overflow-auto p-5">
      <h1 className="text-base font-semibold">Connection settings</h1>
      <p className="mt-1 text-xs text-muted-foreground">
        Manage the acquisition target and recovery simulation.
      </p>
      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Target properties</CardTitle>
            <CardDescription>Local simulated device connection</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableBody>
                {[
                  ["Device", s.target.name],
                  ["Address", s.target.address],
                  ["Channel", s.target.channel],
                  ["Firmware", s.target.firmware],
                  ["Session", s.target.session],
                ].map(([label, value]) => (
                  <TableRow key={label}>
                    <TableCell className="text-muted-foreground">
                      {label}
                    </TableCell>
                    <TableCell className="data-font text-xs">{value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-5 flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!!s.ui.pending || s.connection !== "connected"}
                onClick={() =>
                  dispatch({ type: "command", value: "disconnect" })
                }
              >
                Disconnect
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!!s.ui.pending}
                onClick={() => dispatch({ type: "command", value: "connect" })}
              >
                <Cable />
                Reconnect
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card className="self-start">
          <CardHeader>
            <CardTitle>Recovery simulation</CardTitle>
            <CardDescription>
              Exercise failure paths before connecting a backend.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="fail-next">Fail next parameter apply</Label>
              <Switch
                id="fail-next"
                checked={s.failNext}
                onCheckedChange={(value) =>
                  dispatch({ type: "simulate", value })
                }
              />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Simulates an acknowledgement timeout. The confirmed configuration
              is retained; the next retry succeeds.
            </p>
            <Separator className="my-4" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              No network requests are sent to the displayed target. Replace
              services/adapter.ts to connect your backend.
            </p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
export default function App() {
  const mobile = useIsMobile();
  const s = useSyncExternalStore(adapter.subscribe, adapter.getSnapshot);
  const { ui } = s;
  const drawer = useTerminalDrawer(ui.terminalOpen, s.theme, mobile);
  const reduce = useReducedMotion();
  const connected = s.connection === "connected";
  const busy = !!ui.pending;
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
        event.repeat ||
        event.isComposing ||
        document.querySelector('[role="alertdialog"][data-state="open"]')
      )
        return;
      const editing =
        event.target instanceof Element &&
        event.target.closest('input,textarea,select,[contenteditable="true"]');
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        dispatch({ type: "toggle", key: "commandOpen" });
      } else if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "j" &&
        !editing
      ) {
        event.preventDefault();
        dispatch({ type: "toggle", key: "terminalOpen" });
      } else if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        dispatch({ type: "command", value: "apply" });
      } else if (
        event.code === "Space" &&
        !editing &&
        !(
          event.target instanceof Element &&
          event.target.closest(
            'button,a,[role="switch"],[role="slider"],[role="tab"]',
          )
        ) &&
        !document.querySelector('[role="dialog"][data-state="open"]')
      ) {
        event.preventDefault();
        dispatch({ type: "command", value: "toggle" });
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  useEffect(() => {
    if (JSON.stringify(ui.draft) === JSON.stringify(s.parameters)) return;
    const guard = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [ui.draft, s.parameters]);
  return (
    <MotionConfig
      reducedMotion="user"
      transition={reduce ? { duration: 0 } : feel[s.theme]}
    >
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
            dispatch({ type: "toggle", key: "sidebarOpen", value })
          }
          className="console h-svh min-h-0 overflow-hidden"
        >
          {s.theme === "obsidian" && (
            <div
              className="smoked-stage pointer-events-none"
              aria-hidden="true"
            />
          )}
          <Sidebar collapsible="icon" className="crystal-module">
            <SidebarHeader className="h-14 justify-center border-b">
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    size="lg"
                    tooltip="Field console"
                    aria-label="Field console"
                    onClick={() => dispatch({ type: "view", value: "monitor" })}
                  >
                    <div className="flex aspect-square size-7 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
                      <Cpu className="size-4" />
                    </div>
                    <div className="grid text-left text-sm leading-tight">
                      <span className="font-semibold">Field console</span>
                      <span className="text-[10px] text-muted-foreground">
                        Engineering workspace
                      </span>
                    </div>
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
                        label: "Acquisition",
                        icon: Activity,
                        action: () =>
                          dispatch({ type: "view", value: "monitor" }),
                        active: ui.view === "monitor",
                      },
                      {
                        label: "Event terminal",
                        icon: Terminal,
                        action: () =>
                          dispatch({ type: "toggle", key: "terminalOpen" }),
                        active: false,
                      },
                      {
                        label: "Connection settings",
                        icon: Settings2,
                        action: () =>
                          dispatch({ type: "view", value: "settings" }),
                        active: ui.view === "settings",
                      },
                    ].map((item) => (
                      <SidebarMenuItem key={item.label}>
                        <SidebarMenuButton
                          tooltip={item.label}
                          className="nav-item"
                          aria-label={item.label}
                          aria-current={item.active ? "page" : undefined}
                          isActive={item.active}
                          onClick={item.action}
                        >
                          <Plate id="navigation" active={item.active} />
                          <item.icon />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
            <SidebarFooter className="border-t">
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    aria-label="Search actions"
                    tooltip="Search actions"
                    onClick={() =>
                      dispatch({ type: "toggle", key: "commandOpen" })
                    }
                  >
                    <CommandIcon />
                    <span>Search actions</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarFooter>
            <SidebarRail />
          </Sidebar>
          <SidebarInset className="console-body h-svh min-h-0 overflow-hidden">
            <header className="console-header crystal-module">
              <div className="header-brand">
                <SidebarTrigger />
                <span className="console-title">Control console</span>
                <Button
                  variant="outline"
                  size="sm"
                  className="search-actions hidden h-8 w-44 justify-between text-xs text-muted-foreground"
                  onClick={() =>
                    dispatch({ type: "toggle", key: "commandOpen" })
                  }
                >
                  <span className="flex items-center gap-2">
                    <Search className="size-3" />
                    Search actions…
                  </span>
                  <kbd className="data-font text-[10px]">⌘ K</kbd>
                </Button>
              </div>
              <ThemePicker value={s.theme} />
              <div className="header-actions ml-auto flex items-center gap-3">
                <div className="header-readings hidden items-center gap-4 text-[11px] text-muted-foreground xl:flex">
                  <span className="data-font">
                    <AnimatedNumber
                      value={String(s.telemetry.latency)}
                      places={2}
                    />{" "}
                    ms
                  </span>
                  <span className="data-font">
                    <AnimatedNumber
                      value={
                        connected && s.run === "running"
                          ? s.telemetry.frequency.toFixed(2)
                          : "—"
                      }
                      places={6}
                    />{" "}
                    Hz
                  </span>
                </div>
                <Badge
                  variant="outline"
                  className="data-font hidden gap-1.5 text-[10px] sm:flex"
                >
                  <span
                    className={`size-1.5 rounded-full connection-dot ${s.connection}`}
                  />
                  {s.connection}
                </Badge>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="sound-toggle"
                      aria-label="Control sounds"
                      aria-pressed={ui.sound}
                      onClick={() =>
                        dispatch({ type: "sound", value: !ui.sound })
                      }
                    >
                      {ui.sound ? <Volume2 /> : <VolumeX />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {ui.sound ? "Mute feedback" : "Enable sound feedback"}
                  </TooltipContent>
                </Tooltip>
                <AcquisitionButton snapshot={s} />
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="md:hidden"
                  aria-label="Open parameter controls"
                  aria-haspopup="dialog"
                  aria-expanded={ui.controlsOpen}
                  onClick={() =>
                    dispatch({
                      type: "toggle",
                      key: "controlsOpen",
                      value: true,
                    })
                  }
                >
                  <SlidersHorizontal />
                </Button>
              </div>
            </header>
            <div
              className="flex min-h-0 flex-1 flex-col"
              id="workspace"
              tabIndex={-1}
            >
              <ResizablePanelGroup orientation="vertical">
                <ResizablePanel
                  id="main-workspace"
                  defaultSize={mobile ? "71%" : "78%"}
                  minSize="40%"
                >
                  <ResizablePanelGroup orientation="horizontal">
                    <ResizablePanel
                      id="monitor"
                      defaultSize="76%"
                      minSize="40%"
                    >
                      <div className="monitor-scroll h-full min-h-0 overflow-auto">
                        {ui.view === "monitor" ? (
                          <Suspense
                            fallback={
                              <div
                                role="status"
                                className="flex h-full items-center justify-center text-sm text-muted-foreground"
                              >
                                Loading signal monitor…
                              </div>
                            }
                          >
                            <Monitor snapshot={s} />
                          </Suspense>
                        ) : (
                          <ConnectionSettings snapshot={s} />
                        )}
                      </div>
                    </ResizablePanel>
                    {!mobile && <ResizableHandle withHandle />}
                    {!mobile && (
                      <ResizablePanel
                        id="parameter-controls"
                        defaultSize="24%"
                        minSize={308}
                        maxSize={364}
                        className="hidden md:block"
                      >
                        <ParametersPanel snapshot={s} />
                      </ResizablePanel>
                    )}
                  </ResizablePanelGroup>
                </ResizablePanel>
                <ResizableHandle withHandle disabled={!ui.terminalOpen} />
                <ResizablePanel
                  id="event-terminal"
                  defaultSize={mobile ? "29%" : "22%"}
                  {...drawer}
                >
                  <EventTerminal snapshot={s} />
                </ResizablePanel>
              </ResizablePanelGroup>
            </div>
            <footer className="status-footer flex h-7 shrink-0 items-center gap-4 border-t bg-muted/20 px-4 text-[10px] text-muted-foreground">
              <span className="flex shrink-0 items-center gap-1.5">
                <Check className="size-3" />
                Local simulation
              </span>
              <span className="data-font hidden sm:inline">
                {s.target.session} / v{s.target.firmware}
              </span>
              <div
                role="status"
                aria-live="polite"
                className={`flex min-w-0 flex-1 items-center gap-1 ${ui.error ? "text-destructive" : ""}`}
              >
                <span className="truncate" title={ui.error || ui.notice}>
                  {ui.error || ui.notice}
                </span>
                {(ui.error || ui.notice) && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Dismiss notification"
                    onClick={() => dispatch({ type: "dismiss" })}
                  >
                    <X />
                  </Button>
                )}
              </div>
              <span className="data-font shrink-0">{s.run}</span>
            </footer>
            {ui.commandOpen && (
              <Suspense fallback={null}>
                <ConsoleCommands ui={ui} />
              </Suspense>
            )}
          </SidebarInset>
        </SidebarProvider>
        <Sheet
          open={ui.controlsOpen}
          onOpenChange={(value) =>
            dispatch({ type: "toggle", key: "controlsOpen", value })
          }
        >
          <SheetContent
            className="gap-0 p-0 data-[side=right]:w-full sm:max-w-sm"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              document
                .querySelector<HTMLButtonElement>(
                  '[aria-label="Open parameter controls"]',
                )
                ?.focus();
            }}
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Acquisition parameters</SheetTitle>
              <SheetDescription>
                Adjust sensor parameters and session safeguards.
              </SheetDescription>
            </SheetHeader>
            <ParametersPanel snapshot={s} />
          </SheetContent>
        </Sheet>
        <AlertDialog
          open={!!ui.confirmation}
          onOpenChange={(open) => {
            if (!open && !busy) dispatch({ type: "confirm", value: null });
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {ui.confirmation === "clear"
                  ? "Clear event history?"
                  : ui.confirmation === "reset"
                    ? "Reset this session?"
                    : "Emergency stop?"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {ui.confirmation === "clear"
                  ? "All retained events will be removed. New events will continue to be recorded."
                  : ui.confirmation === "reset"
                    ? "Acquisition will stop. Parameters and sample counters will be restored to defaults. Event history is retained."
                    : "Stop acquisition and latch the session. Reset is required before starting again. This controls the simulated session only."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            {ui.error && (
              <p className="text-xs text-destructive" role="alert">
                {ui.error}
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="secondary"
                disabled={busy}
                onClick={(event) => {
                  event.preventDefault();
                  dispatch({
                    type: "command",
                    value:
                      ui.confirmation === "clear"
                        ? "clear"
                        : ui.confirmation === "reset"
                          ? "reset"
                          : "emergency",
                  });
                }}
              >
                {busy
                  ? "Executing…"
                  : ui.confirmation === "clear"
                    ? "Clear history"
                    : ui.confirmation === "reset"
                      ? "Reset session"
                      : "Confirm stop"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TooltipProvider>
    </MotionConfig>
  );
}
