import { lazy, Suspense, useEffect, useSyncExternalStore } from "react";
import {
  ArrowRight,
  ChartNoAxesCombined,
  Check,
  Database,
  Download,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
  Table2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
export default function App() {
  const s = useSyncExternalStore(adapter.subscribe, adapter.getSnapshot);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", s.theme === "dark");
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", s.theme === "dark" ? "#09090b" : "#ffffff");
  }, [s.theme]);
  useEffect(() => {
    document.documentElement.dataset.accent = s.ui.previewAccent ?? s.accent;
  }, [s.accent, s.ui.previewAccent]);
  return (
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
        className="h-svh min-h-0 overflow-hidden"
      >
        <Sidebar collapsible="icon">
          <SidebarHeader className="h-14 justify-center border-b">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  size="lg"
                  tooltip="Field operations"
                  onClick={() =>
                    document
                      .getElementById("overview-title")
                      ?.scrollIntoView({ block: "start" })
                  }
                >
                  <div className="flex aspect-square size-7 items-center justify-center rounded-lg bg-sidebar-accent">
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
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive
                      tooltip="Delivery overview"
                      onClick={() =>
                        document
                          .getElementById("overview-title")
                          ?.scrollIntoView({ block: "start" })
                      }
                    >
                      <ChartNoAxesCombined />
                      <span>Delivery overview</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      tooltip="Delivery records"
                      onClick={() => {
                        document
                          .getElementById("deliveries-title")
                          ?.scrollIntoView({ block: "start" });
                        document
                          .querySelector<HTMLInputElement>(
                            '[name="delivery-search"]',
                          )
                          ?.focus();
                      }}
                    >
                      <Table2 />
                      <span>Delivery records</span>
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
                  aria-label={`Switch to ${s.theme === "dark" ? "light" : "dark"} theme`}
                  tooltip={`Switch to ${s.theme === "dark" ? "light" : "dark"} theme`}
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
              <span className="truncate text-sm font-semibold">Operations</span>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <Badge
                variant="outline"
                className="hidden data-font text-[10px] sm:inline-flex"
              >
                <span className="size-1.5 rounded-full bg-[var(--status-online)]" />
                Mock dataset
              </Badge>
              <time
                className="hidden data-font text-[10px] text-muted-foreground md:inline"
                dateTime={new Date(s.updatedAt).toISOString()}
              >
                Updated {clock(s.updatedAt)}
              </time>
              <Button
                variant="outline"
                size="sm"
                disabled={!!s.pending}
                aria-label="Refresh delivery data"
                onClick={() => void adapter.dispatch({ type: "refresh" })}
              >
                <RefreshCw
                  className={s.pending === "refresh" ? "animate-spin" : ""}
                />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
              <Button
                size="sm"
                onClick={() => void adapter.dispatch({ type: "export" })}
              >
                <Download />
                <span className="hidden sm:inline">Export report</span>
                <span className="sm:hidden">Export</span>
              </Button>
            </div>
          </header>
          <ScrollArea
            className="min-h-0 flex-1"
            aria-label="Operations dashboard"
          >
            <div
              id="workspace"
              tabIndex={-1}
              className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 lg:p-6"
            >
              <div className="mb-1">
                <h1
                  id="overview-title"
                  className="text-xl font-semibold tracking-tight"
                >
                  Delivery overview
                </h1>
                <p className="mt-1 text-xs text-muted-foreground">
                  Monitor event delivery, inspect failures and keep endpoints
                  healthy.
                </p>
              </div>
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
          </ScrollArea>
          <footer className="flex h-7 shrink-0 items-center gap-3 border-t bg-muted/20 px-4 text-[10px] text-muted-foreground">
            <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
              <Check className="size-3" />
              Local workspace
            </span>
            <span
              className={`min-w-0 flex-1 truncate ${s.error ? "text-destructive" : ""}`}
              role="status"
              aria-live="polite"
              title={s.error || s.notice}
            >
              {s.error ||
                s.notice ||
                "Mock delivery data · Changes remain in this session"}
            </span>
            <span className="data-font shrink-0">{s.total} records</span>
          </footer>
        </SidebarInset>
        <Details snapshot={s} />
      </SidebarProvider>
    </TooltipProvider>
  );
}
