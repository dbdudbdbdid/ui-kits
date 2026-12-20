import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useSyncExternalStore,
  useState,
  useRef,
} from "react";
import {
  Box,
  BatteryFull,
  ChartSpline,
  ChevronDown,
  ChevronUp,
  Copy,
  Gamepad2,
  Bot,
  Map,
  MapPinned,
  OctagonAlert,
  Pause,
  Play,
  Plug,
  Radio,
  Scan,
  Settings2,
  Terminal,
  Wifi,
} from "lucide-react";
import {
  Sidebar,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarMenu,
  SidebarMenuItem,
  SidebarContent,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
} from "./components/ui/sidebar";
import { Button } from "./components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./components/ui/tabs";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "./components/ui/toggle-group";
import { TooltipProvider } from "./components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
  SelectItem,
} from "./components/ui/select";
import {
  Sheet,
  SheetTitle,
  SheetContent,
  SheetHeader,
  SheetDescription,
} from "./components/ui/sheet";
import {
  AlertDialog,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "./components/ui/alert-dialog";
import {
  PackPicker,
  ShowStatus,
  TopActions,
  showcase,
} from "./components/console-actions";
import { currentPack, shortcuts } from "./services/console";
import { useConsoleMotion } from "./components/console-motion";
const Commands = lazy(() => import("./components/commands"));
import { AccentPicker } from "./components/accent-picker";
import { adapter, dispatch, input } from "./services/adapter";
import type { Snapshot, Mode, Protocol } from "./services/contracts";
import { baseActive, baseLocked, workspaces } from "./services/manipulation";
const ArmPanel = lazy(() =>
  import("./components/arms").then((m) => ({ default: m.ArmPanel })),
);
const ArmToolbar = lazy(() =>
  import("./components/arms").then((m) => ({ default: m.ArmToolbar })),
);
const ArmStage = lazy(() =>
  import("./components/arm-stage").then((m) => ({ default: m.ArmStage })),
);
const Stage = lazy(() => import("./components/stage"));
import { Panel } from "./components/panel";
const Plot = lazy(() => import("./components/plot"));
const ui = (value: Partial<Snapshot["ui"]>) => dispatch({ type: "ui", value });
const timestamp = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
function Diagnostics({ s }: { s: Snapshot }) {
  const { drawer, diagnostics, follow, level, keyword } = s.ui;
  const box = useRef<HTMLDivElement>(null);
  const logs = adapter.filteredLogs();
  useEffect(() => {
    if (box.current && follow) box.current.scrollTop = box.current.scrollHeight;
  }, [drawer, diagnostics, level, keyword, follow, s.ui.source, s.logs]);
  return (
    <Tabs
      className={
        "diagnostics min-w-0 shrink-0 gap-0 border-t bg-card " +
        (drawer ? "h-[280px] sm:h-[218px]" : "h-11")
      }
      inert={s.ui.showcase}
      value={diagnostics === "System Logs" ? "logs" : diagnostics}
      onValueChange={(v) =>
        ui({
          drawer: true,
          diagnostics: v === "logs" ? "System Logs" : "Telemetry",
        })
      }
    >
      <div className="flex h-11 shrink-0 items-center gap-2 border-b px-3">
        <TabsList>
          <TabsTrigger value="logs" onClick={() => ui({ drawer: true })}>
            <Terminal />
            System Logs
          </TabsTrigger>
          <TabsTrigger value="Telemetry" onClick={() => ui({ drawer: true })}>
            <ChartSpline />
            Telemetry
          </TabsTrigger>
        </TabsList>
        <span className="ml-auto hidden data-font text-[10px] text-muted-foreground sm:inline">
          {logs.length} events
        </span>
        <Button
          variant="ghost"
          className="ml-auto sm:ml-0"
          size="icon-sm"
          aria-expanded={drawer}
          aria-label="Toggle diagnostics"
          onClick={() => ui({ drawer: !drawer })}
        >
          {drawer ? <ChevronDown /> : <ChevronUp />}
        </Button>
      </div>
      <TabsContent
        value="logs"
        className={"m-0 min-h-0 flex-col " + (drawer ? "flex" : "hidden")}
      >
        <div className="flex flex-wrap items-center gap-2 border-b px-3 py-1.5">
          <ToggleGroup
            type="single"
            size="sm"
            variant="outline"
            aria-label="Log level"
            value={level}
            onValueChange={(v) => {
              if (v) ui({ level: v as typeof level });
            }}
          >
            {["ALL", "INFO", "WARN", "ERROR"].map((v) => (
              <ToggleGroupItem
                key={v}
                value={v}
                className="data-font text-[10px]"
              >
                {v}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Select
            value={s.ui.source}
            onValueChange={(v) => ui({ source: v as Snapshot["ui"]["source"] })}
          >
            <SelectTrigger
              size="sm"
              aria-label="Log source"
              className="h-7 data-font text-[10px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["ALL", "BASE", "ARMS", "SAFETY"].map((v) => (
                <SelectItem key={v} value={v}>
                  {v === "ALL" ? "All sources" : v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            name="keyword"
            autoComplete="off"
            placeholder="Filter logs…"
            value={keyword}
            aria-label="Filter logs"
            className="order-last h-7 w-full text-xs sm:order-none sm:w-40 lg:w-52"
            onChange={(e) => ui({ keyword: e.target.value })}
          />
          <Button
            size="icon-sm"
            className="ml-auto"
            variant="ghost"
            aria-label={follow ? "Pause auto-scroll" : "Resume auto-scroll"}
            title={follow ? "Pause auto-scroll" : "Resume auto-scroll"}
            onClick={() => ui({ follow: !follow })}
          >
            {follow ? <Pause /> : <Play />}
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            title="Copy logs"
            aria-label="Copy logs"
            disabled={!logs.length}
            onClick={() => dispatch({ type: "copy" })}
          >
            <Copy />
          </Button>
        </div>
        <div
          className="min-h-0 flex-1 overflow-auto px-4 py-2 data-font text-[11px]"
          tabIndex={0}
          role="log"
          aria-label="System events"
          ref={box}
        >
          {logs.map((l) => (
            <div
              key={l.id}
              className="grid grid-cols-[60px_44px_minmax(0,1fr)] items-center gap-2 py-0.5 sm:grid-cols-[68px_48px_100px_minmax(0,1fr)]"
            >
              <time className="text-muted-foreground">
                {timestamp.format(l.time)}
              </time>
              <span className={"log-badge log-" + l.level.toLowerCase()}>
                {l.level}
              </span>
              <span className="hidden truncate text-muted-foreground sm:block">
                {l.source}
              </span>
              <span className="break-words">{l.message}</span>
            </div>
          ))}
          {!logs.length && <p>No matching events.</p>}
        </div>
      </TabsContent>
      <TabsContent value="Telemetry" className="m-0 min-h-0">
        {drawer && (
          <Suspense fallback={<p role="status">Loading telemetry…</p>}>
            <Plot s={s} />
          </Suspense>
        )}
      </TabsContent>
    </Tabs>
  );
}
function Connection({ s }: { s: Snapshot }) {
  const [protocol, choose] = useState(s.protocol),
    [url, edit] = useState(s.host);
  return (
    <Sheet open={s.ui.settings} onOpenChange={(settings) => ui({ settings })}>
      <SheetContent className="w-full">
        <SheetHeader>
          <SheetTitle>Connection settings</SheetTitle>
          <SheetDescription>
            Changing targets stops the current session. Remote control requires
            a configured robot gateway.
          </SheetDescription>
        </SheetHeader>
        <form
          className="space-y-4 px-4"
          onSubmit={(e) => {
            e.preventDefault();
            dispatch({ type: "connect", protocol, host: url });
          }}
        >
          <Label htmlFor="protocol">Protocol</Label>
          <Select
            value={protocol}
            onValueChange={(v) => {
              choose(v as Protocol);
              edit(adapter.endpoints[v as Protocol]);
            }}
          >
            <SelectTrigger id="protocol" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.keys(adapter.endpoints).map((v) => (
                <SelectItem key={v} value={v}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Label htmlFor="host">Target host</Label>
          <Input
            required
            id="host"
            name="host"
            className="data-font"
            autoComplete="off"
            disabled={protocol === "Mock"}
            value={url}
            onChange={(e) => edit(e.target.value)}
          />
          <Button type="submit" className="w-full">
            Connect
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
export default function App() {
  const s = useSyncExternalStore(adapter.subscribe, adapter.getSnapshot);
  const { ui: u, estop, telemetry: t } = s;
  const pack = currentPack(s);
  useConsoleMotion(pack, u.showcase);
  const stop = () => {
    dispatch({ type: "estop" });
    input.release();
  };
  useLayoutEffect(() => {
    document.documentElement.dataset.themePack = pack;
    document.documentElement.classList.toggle("dark", s.theme === "dark");
    document.documentElement.dataset.accent = u.previewAccent ?? s.accent;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        pack === "atelier"
          ? "#F2F1EC"
          : pack === "instrument"
            ? "#0A0D10"
            : "#06070A",
      );
  }, [pack, s.theme, s.accent, u.previewAccent]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      const state = adapter.getSnapshot();
      const modal = !!document.querySelector(
        '[role="dialog"],[role="listbox"],[role="alertdialog"]',
      );
      const editing =
        e.target instanceof Element &&
        !!e.target.closest("input,textarea,select,[contenteditable=true]");
      const shortcut = shortcuts(e, editing, modal);
      if (shortcut === "estop" && !state.estop.latched) {
        stop();
        return;
      }
      if (shortcut === "commands") {
        e.preventDefault();
        input.release();
        dispatch({ type: "commands", value: true });
        return;
      }
      if (shortcut === "showcase") {
        e.preventDefault();
        showcase();
        return;
      }
      if (
        state.ui.showcase ||
        state.ui.commands ||
        modal ||
        editing ||
        e.repeat ||
        e.isComposing ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target instanceof Element && e.target.closest("[role=slider]"))
      )
        return;
      if (/^[wasdqe]$/i.test(e.key)) {
        e.preventDefault();
        input.key(e.key.toLowerCase(), true);
      }
    }
    function up(e: KeyboardEvent) {
      input.key(e.key.toLowerCase(), false);
    }
    function focus(e: FocusEvent) {
      if (
        e.target instanceof Element &&
        e.target.closest(
          "input,textarea,[role=dialog],[role=listbox],[contenteditable=true]",
        )
      )
        input.release();
    }
    function full() {
      if (!document.fullscreenElement && adapter.getSnapshot().ui.showcase)
        dispatch({ type: "showcase" });
    }
    document.addEventListener("fullscreenchange", full);
    window.addEventListener("keydown", keys, true);
    window.addEventListener("keyup", up, true);
    window.addEventListener("blur", input.release);
    window.addEventListener("pagehide", input.release);
    document.addEventListener("visibilitychange", input.release);
    document.addEventListener("focusin", focus);
    return () => {
      document.removeEventListener("fullscreenchange", full);
      window.removeEventListener("keydown", keys, true);
      window.removeEventListener("keyup", up, true);
      window.removeEventListener("blur", input.release);
      window.removeEventListener("pagehide", input.release);
      document.removeEventListener("visibilitychange", input.release);
      document.removeEventListener("focusin", focus);
      input.release();
    };
  }, []);
  const hasBase = !!s.capabilities.base?.enabled,
    arms = s.workspace === "Arms" || !hasBase;
  const online = s.connection === "Online";
  return (
    <TooltipProvider>
      <a
        href="#stage"
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-card focus:p-3"
      >
        Skip to viewport
      </a>
      <SidebarProvider
        data-showcase={u.showcase}
        open={u.sidebar}
        onOpenChange={(sidebar) => ui({ sidebar })}
        className="h-svh min-h-0 overflow-hidden"
      >
        <Sidebar collapsible="icon">
          <SidebarHeader className="h-14 justify-center border-b">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  size="lg"
                  tooltip="Robot console"
                  onClick={() => ui({ sidebar: !u.sidebar })}
                >
                  <div className="grid size-7 shrink-0 place-items-center rounded-lg bg-sidebar-accent">
                    <Scan className="size-4" />
                  </div>
                  <span className="font-semibold">Robot console</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent className="p-2">
            <SidebarMenu>
              {(
                [
                  ...workspaces(s.capabilities).map(
                    (w) =>
                      [
                        w,
                        w === "Base"
                          ? Gamepad2
                          : w === "Arms"
                            ? Bot
                            : MapPinned,
                        () => {
                          input.release();
                          dispatch({ type: "workspace", value: w });
                        },
                        s.workspace === w,
                      ] as const,
                  ),
                  [
                    "Diagnostics",
                    Terminal,
                    () => ui({ drawer: !u.drawer }),
                    false,
                  ],
                ] as const
              ).map(([name, Icon, fn, active]) => (
                <SidebarMenuItem key={name}>
                  <SidebarMenuButton
                    tooltip={name}
                    isActive={active}
                    onClick={fn}
                  >
                    <Icon />
                    <span>{name}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Connection settings"
                  onClick={() => ui({ settings: true })}
                >
                  <Settings2 />
                  <span>Connection settings</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <PackPicker s={s} />
              </SidebarMenuItem>
              <SidebarMenuItem>
                <AccentPicker snapshot={s} />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="min-w-0 overflow-hidden">
          <header className="console-bar flex shrink-0 flex-wrap items-center gap-2 border-b px-2 py-2 sm:px-4 2xl:min-h-14 2xl:gap-3">
            <SidebarTrigger />
            <Button
              variant="ghost"
              className="min-w-0 max-w-[34%] shrink gap-2 px-1 sm:max-w-56"
              title={s.connection + " · " + s.host}
              onClick={() => ui({ settings: true })}
            >
              <span
                className={
                  "size-2 shrink-0 rounded-full " +
                  (online
                    ? "bg-[var(--status-online)]"
                    : s.connection === "Connecting"
                      ? "bg-[var(--status-connecting)]"
                      : "bg-[var(--status-offline)]")
                }
              />
              <span className="truncate data-font text-xs">{s.host}</span>
              <span className="hidden data-font text-[10px] text-muted-foreground sm:inline">
                {s.protocol}
              </span>
              <span className="sr-only">Choose connection</span>
              <ChevronDown />
            </Button>
            {s.protocol === "Mock" && (
              <Select
                value={s.hardware}
                onValueChange={(value) => {
                  input.release();
                  dispatch({ type: "preset", value });
                }}
              >
                <SelectTrigger
                  aria-label="Hardware preset"
                  size="sm"
                  className="order-2 min-w-0 max-w-full text-xs sm:order-none"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {adapter.hardware.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <ToggleGroup
              aria-label="Workspace"
              type="single"
              variant="outline"
              size="sm"
              className="order-3 sm:order-none"
              value={s.workspace}
              onValueChange={(v) => {
                if (v) {
                  input.release();
                  dispatch({
                    type: "workspace",
                    value: v as Snapshot["workspace"],
                  });
                }
              }}
            >
              {workspaces(s.capabilities).map((w) => (
                <ToggleGroupItem className="text-xs" key={w} value={w}>
                  {w}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {hasBase && (
              <span
                className="order-4 flex items-center gap-1.5 data-font text-[11px] sm:order-none"
                title={
                  baseLocked(s)
                    ? "Drive inhibited by arm or sequence"
                    : "Chassis status"
                }
              >
                <span
                  className={
                    "size-1.5 rounded-full " +
                    (baseActive(s) && s.sequence.state !== "Paused"
                      ? "bg-[var(--status-connecting)]"
                      : "bg-muted-foreground")
                  }
                />
                {!online
                  ? "Base offline"
                  : baseActive(s) && s.sequence.state !== "Paused"
                    ? "Base Active"
                    : "Base Parked"}
              </span>
            )}
            {s.workspace === "Base" && (
              <ToggleGroup
                className="order-5 sm:order-none"
                variant="outline"
                size="sm"
                type="single"
                value={s.mode}
                aria-label="Operating mode"
                onValueChange={(v) => {
                  if (v) {
                    input.release();
                    dispatch({ type: "mode", value: v as Mode });
                  }
                }}
                disabled={!online || estop.latched || baseLocked(s)}
              >
                {["Manual", "Nav", "Idle"].map((v) => (
                  <ToggleGroupItem className="text-xs" key={v} value={v}>
                    {v}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}
            <div className="order-last flex w-full flex-wrap items-center gap-x-5 gap-y-1 data-font text-[11px] sm:justify-center 2xl:order-none 2xl:w-auto 2xl:flex-1">
              {(
                [
                  [
                    BatteryFull,
                    t.battery.toFixed(0) + "% · " + t.voltage.toFixed(1) + " V",
                    "Battery",
                  ],
                  [Wifi, t.latency + " ms", "Latency"],
                  [Scan, t.confidence.toFixed(1) + "%", "Localization"],
                  [Radio, t.linear.toFixed(2) + " m/s", "Speed"],
                ] as const
              )
                .filter(([, , name]) => hasBase || name === "Latency")
                .map(([Icon, value, name]) => (
                  <span
                    className="flex items-center gap-1.5"
                    key={name}
                    title={name}
                  >
                    <Icon className="size-4 text-muted-foreground" />
                    <span className="sr-only">{name}</span>
                    {online ? value : "—"}
                  </span>
                ))}
            </div>
            <TopActions s={s} />
            {u.showcase && <ShowStatus s={s} />}
            <Button
              key={String(estop.latched)}
              className="estop ml-auto h-9 gap-2 border-red-700 bg-red-700 px-3 text-white hover:bg-red-800"
              disabled={estop.latched && !online}
              onPointerDown={(e) => {
                if (!estop.latched && e.button === 0) stop();
              }}
              onClick={() => {
                if (!estop.latched) stop();
                else dispatch({ type: "request-release" });
              }}
              aria-keyshortcuts="Escape"
            >
              <OctagonAlert />
              {estop.latched ? "Release E-Stop" : "E-Stop"}
              {!estop.latched && (
                <kbd className="hidden data-font text-[10px] sm:inline">
                  Esc
                </kbd>
              )}
            </Button>
          </header>
          <div
            className="flex min-h-0 flex-1 flex-col overflow-auto lg:overflow-hidden"
            tabIndex={0}
            role="region"
            aria-label="Robot workspace"
          >
            <div className="console-body grid shrink-0 grid-cols-1 lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_340px]">
              <div
                id="stage"
                tabIndex={-1}
                className={
                  "flex h-[540px] min-w-0 flex-col lg:h-full lg:min-h-0 " +
                  (arms || !u.mapView ? "max-sm:h-[670px]" : "")
                }
              >
                {arms || !u.mapView ? (
                  <Suspense
                    fallback={<p role="status">Loading robot viewport…</p>}
                  >
                    {arms ? (
                      <ArmToolbar s={s} />
                    ) : (
                      <div className="flex h-11 shrink-0 items-center gap-3 border-b px-3">
                        <Box className="size-4 text-muted-foreground" />
                        <h1 className="truncate text-sm font-semibold">
                          {s.hardware}
                        </h1>
                        <Button
                          size="sm"
                          className="ml-auto"
                          variant="outline"
                          onClick={() => ui({ mapView: true })}
                        >
                          <Map />
                          Navigation
                        </Button>
                      </div>
                    )}
                    <ArmStage key={s.hardware + s.workspace} s={s} />
                  </Suspense>
                ) : (
                  <>
                    <div className="flex h-11 shrink-0 items-center gap-2 border-b px-3">
                      <Map className="size-4 text-muted-foreground" />
                      <h1 className="text-sm font-semibold">
                        {u.swapped ? u.stream : "Navigation"}
                      </h1>
                      <span className="min-w-0 truncate data-font text-[11px] text-muted-foreground">
                        {s.map.name}
                      </span>
                      <span className="ml-auto hidden items-center gap-2 text-[11px] text-muted-foreground md:flex">
                        <span className="size-1.5 rounded-full bg-cyan-400" />
                        Laser scan
                        <span className="ml-3 w-4 border-t-2 border-dashed border-primary" />
                        Waypoints
                        <span className="ml-3 w-4 border-t-2 border-primary" />
                        Planned path
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="ml-auto md:ml-0"
                        onClick={() => ui({ mapView: false, mini: true })}
                      >
                        <Box />
                        3D Model
                      </Button>
                    </div>
                    <div className="min-h-0 flex-1">
                      <Suspense fallback={<p role="status">Loading map…</p>}>
                        <Stage s={s} />
                      </Suspense>
                    </div>
                  </>
                )}
              </div>
              <aside
                inert={u.showcase}
                aria-label="Robot controls"
                className="min-h-0 min-w-0 border-l"
              >
                {arms ? (
                  <Suspense
                    fallback={<p role="status">Loading arm controls…</p>}
                  >
                    <ArmPanel key={s.hardware + s.workspace} s={s} />
                  </Suspense>
                ) : (
                  <Panel s={s} />
                )}
              </aside>
            </div>
            <Diagnostics s={s} />
          </div>
          <footer className="flex h-7 shrink-0 items-center gap-3 border-t px-3 data-font text-[10px] text-muted-foreground">
            <Plug className="size-3" />
            {s.protocol} · {s.connection}
            <span
              className={
                "min-w-0 flex-1 truncate " +
                (estop.latched ? "semantic-negative" : "")
              }
              role="status"
            >
              {estop.latched
                ? estop.releasing
                  ? "Waiting for release acknowledgement"
                  : "E-STOP LATCHED"
                : s.notice || "Ready"}
            </span>
            <time>{timestamp.format(t.time)}</time>
          </footer>
        </SidebarInset>
        {u.settings && <Connection s={s} />}
        {u.commands && (
          <Suspense fallback={null}>
            <Commands s={s} />
          </Suspense>
        )}
        <AlertDialog
          open={estop.confirming}
          onOpenChange={(v) => {
            if (!v) dispatch({ type: "dismiss-release" });
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Release E-Stop?</AlertDialogTitle>
              <AlertDialogDescription>
                Confirm the area is clear. The robot will stay idle until you
                issue a new command.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep stopped</AlertDialogCancel>
              <AlertDialogAction onClick={() => dispatch({ type: "release" })}>
                Confirm release
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SidebarProvider>
    </TooltipProvider>
  );
}
