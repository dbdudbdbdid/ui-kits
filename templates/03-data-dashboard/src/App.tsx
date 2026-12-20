import {
  lazy,
  Suspense,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ChartNoAxesCombined,
  Check,
  Database,
  Download,
  Loader2,
  RefreshCw,
  Table2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  useSidebar,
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
import { MotionConfig, useReducedMotion } from "motion/react";
import { Plate, ThemePicker, feel } from "@/components/dashboard/transitions";
import { Details } from "@/components/dashboard/details";
import { adapter } from "@/services/adapter";
const Charts = lazy(() =>
  import("@/components/dashboard/charts").then((module) => ({
    default: module.Charts,
  })),
);
const Deliveries = lazy(() =>
  import("@/components/dashboard/deliveries").then((module) => ({
    default: module.Deliveries,
  })),
);
const clock = (value: number) =>
  new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(value);

type Section = "overview" | "records";
function Navigation({
  active,
  onNavigate,
}: {
  active: Section;
  onNavigate: (key: Section) => void;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const go = (id: Section) => {
    if (isMobile) setOpenMobile(false);
    onNavigate(id);
  };
  return (
    <Sidebar collapsible="icon" className="crystal-module">
      <SidebarHeader className="h-14 justify-center border-b">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="Field operations"
              aria-label="Field operations"
              onClick={() => go("overview")}
            >
              <div className="flex size-7 items-center justify-center rounded-lg bg-sidebar-accent">
                <Database className="size-4" />
              </div>
              <span className="font-semibold">Field operations</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {(
                [
                  {
                    id: "overview",
                    label: "Delivery overview",
                    Icon: ChartNoAxesCombined,
                  },
                  { id: "records", label: "Delivery records", Icon: Table2 },
                ] as const
              ).map(({ id, label, Icon }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton
                    tooltip={label}
                    aria-label={label}
                    aria-current={active === id ? "location" : undefined}
                    className="nav-item"
                    isActive={active === id}
                    onClick={() => go(id)}
                  >
                    <Plate id="navigation" active={active === id} />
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
  const s = useSyncExternalStore(adapter.subscribe, adapter.getSnapshot);
  const reduce = useReducedMotion();
  const [active, setActive] = useState<Section>("overview");
  const navigate = (id: Section) => {
    setActive(id);
    const workspace = document.getElementById("workspace");
    if (id === "overview") {
      workspace?.scrollTo({ top: 0 });
      workspace?.focus({ preventScroll: true });
    } else {
      document
        .getElementById("deliveries-title")
        ?.scrollIntoView({ block: "start" });
      document
        .querySelector<HTMLInputElement>('[name="delivery-search"]')
        ?.focus({ preventScroll: true });
    }
  };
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
          open={s.ui.sidebarOpen}
          onOpenChange={(value) =>
            void adapter.dispatch({ type: "sidebar", value })
          }
          className="console h-svh min-h-0 overflow-hidden"
        >
          {s.theme === "obsidian" && (
            <div
              className="smoked-stage pointer-events-none"
              aria-hidden="true"
            />
          )}
          <Navigation active={active} onNavigate={navigate} />
          <SidebarInset className="console-body h-svh min-h-0 overflow-hidden">
            <header className="console-header crystal-module">
              <div className="header-brand">
                <SidebarTrigger />
                <h1 id="overview-title" className="console-title">
                  <span className="title-prefix">Delivery </span>overview
                </h1>
              </div>
              <ThemePicker value={s.theme} />
              <div className="header-actions ml-auto flex items-center">
                <time
                  className="last-update data-font text-muted-foreground"
                  dateTime={new Date(s.updatedAt).toISOString()}
                >
                  Updated {clock(s.updatedAt)}
                </time>
                <Badge className="data-font" variant="outline">
                  <span className="size-1.5 rounded-full bg-[var(--status-online)]" />
                  Mock dataset
                </Badge>
                <Button
                  variant="outline"
                  className="refresh crystal crystal-btn"
                  size="sm"
                  disabled={!!s.pending}
                  aria-label="Refresh delivery data"
                  onClick={() => void adapter.dispatch({ type: "refresh" })}
                >
                  <RefreshCw
                    className={s.pending === "refresh" ? "animate-spin" : ""}
                  />
                  <span>Refresh</span>
                </Button>
                <Button
                  size="sm"
                  className="acquire apply crystal crystal-btn"
                  onClick={() => void adapter.dispatch({ type: "export" })}
                >
                  <span className="key-led" aria-hidden data-on="true" />
                  <Download />
                  <span>
                    Export<span className="export-suffix"> report</span>
                  </span>
                </Button>
              </div>
            </header>
            <div
              id="workspace"
              tabIndex={-1}
              role="region"
              aria-label="Operations dashboard"
              onFocusCapture={(e) =>
                setActive(
                  e.target.closest(".deliveries") ? "records" : "overview",
                )
              }
            >
              <Suspense
                fallback={
                  <div
                    className="flex h-80 items-center justify-center gap-2 text-xs text-muted-foreground"
                    role="status"
                  >
                    <Loader2 className="size-4 animate-spin" />
                    Loading delivery charts…
                  </div>
                }
              >
                <Charts snapshot={s} />
              </Suspense>
              <Suspense
                fallback={
                  <div
                    className="flex h-40 items-center justify-center gap-2 text-xs text-muted-foreground"
                    role="status"
                  >
                    <Loader2 className="size-4 animate-spin" />
                    Loading delivery records…
                  </div>
                }
              >
                <Deliveries snapshot={s} />
              </Suspense>
            </div>

            <footer className="status-footer flex h-7 shrink-0 items-center gap-3 text-muted-foreground">
              <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
                <Check className="size-3" />
                Local workspace
              </span>
              <span
                className={`data-font min-w-0 flex-1 truncate ${s.error ? "text-destructive" : ""}`}
                role="status"
                aria-live="polite"
                title={s.error || s.notice}
              >
                {s.error || s.notice || (
                  <>
                    <span className="sm:hidden">Mock data · Session only</span>
                    <span className="hidden sm:inline">
                      Mock delivery data · Changes remain in this session
                    </span>
                  </>
                )}
              </span>
              <span className="data-font shrink-0">{s.total} records</span>
            </footer>
          </SidebarInset>
          <Details snapshot={s} />
        </SidebarProvider>
      </TooltipProvider>
    </MotionConfig>
  );
}
