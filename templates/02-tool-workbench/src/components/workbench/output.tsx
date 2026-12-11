import {
  Check,
  CircleAlert,
  Copy,
  Download,
  FileJson,
  ListChecks,
  Terminal,
  Workflow,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { adapter } from "@/services/adapter";
import type { OutputTab, Snapshot } from "@/services/contracts";
const number = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);
const time = (value: number) =>
  new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(value);

export function Output({ snapshot: s }: { snapshot: Snapshot }) {
  const result = s.result;
  return (
    <section className="flex h-full min-h-0 flex-col" aria-label="Task output">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold">Execution output</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Inspect the batch before sending it downstream.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!result}
            onClick={() => void adapter.dispatch({ type: "copy" })}
          >
            <Copy />
            Copy
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!result}
            onClick={() => void adapter.dispatch({ type: "export" })}
          >
            <Download />
            Export JSON
          </Button>
        </div>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-4 border-b bg-muted/20 px-5 py-4 lg:grid-cols-4">
        {[
          ["Records processed", result ? number(result.total) : "—"],
          ["Valid records", result ? number(result.valid) : "—"],
          ["Warnings", result ? number(result.warnings) : "—"],
          ["Execution time", `${number(s.elapsed)} ms`],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="text-[11px] text-muted-foreground">{label}</p>
            <p className="data-font mt-1.5 text-lg font-medium tracking-tight">
              {value}
            </p>
          </div>
        ))}
      </div>
      {s.status === "running" && (
        <div className="space-y-2 border-b px-5 py-3" role="status">
          <div className="flex justify-between text-xs">
            <span>Processing event batch…</span>
            <span className="data-font">{s.progress}%</span>
          </div>
          <Progress value={s.progress} aria-label="Task progress" />
        </div>
      )}
      <Tabs
        value={s.ui.tab}
        onValueChange={(value) =>
          void adapter.dispatch({ type: "tab", value: value as OutputTab })
        }
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
          <TabsList>
            <TabsTrigger value="results">
              <ListChecks />
              Records
            </TabsTrigger>
            <TabsTrigger value="json">
              <FileJson />
              JSON
            </TabsTrigger>
            <TabsTrigger value="logs">
              <Terminal />
              Run logs
            </TabsTrigger>
          </TabsList>
          <span className="data-font text-[10px] text-muted-foreground">
            {result?.id ??
              (s.status === "running" ? "PROCESSING" : "NO RESULT")}
          </span>
        </div>
        <TabsContent value="results" className="m-0 min-h-0 flex-1">
          <ScrollArea className="h-full" aria-label="Structured records">
            {!result ? (
              <div className="flex min-h-80 flex-col items-center justify-center gap-3 p-8 text-center">
                <Workflow className="size-7 text-muted-foreground" />
                <h3 className="text-sm font-medium">
                  {s.status === "running"
                    ? "Processing your batch…"
                    : s.status === "failed"
                      ? "Fix the input and run again"
                      : "No result to display"}
                </h3>
                <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                  {s.status === "failed"
                    ? s.error
                    : "Completed records appear here. Previous results remain available in History."}
                </p>
              </div>
            ) : (
              <div className="grid gap-3 p-5 xl:grid-cols-2">
                {result.records.map((row, index) => (
                  <Card
                    key={`${row.id}-${index}`}
                    className="gap-0 py-0 shadow-xs"
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="data-font truncate text-xs font-medium">
                            {row.id}
                          </p>
                          <p className="mt-1.5 break-all text-xs text-muted-foreground">
                            {row.event || "Missing event type"}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className={`data-font shrink-0 ${row.status === "valid" ? "semantic-positive" : "semantic-warning"}`}
                        >
                          {row.status === "valid" ? <Check /> : <CircleAlert />}
                          {row.status}
                        </Badge>
                      </div>
                      <dl className="mt-5 grid grid-cols-2 gap-4 border-t pt-3">
                        <div>
                          <dt className="text-[10px] text-muted-foreground">
                            Amount
                          </dt>
                          <dd className="data-font mt-1 text-xs">
                            {number(row.amount)}{" "}
                            <span className="text-muted-foreground">
                              {row.currency}
                            </span>
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-[10px] text-muted-foreground">
                            Contact
                          </dt>
                          <dd className="data-font mt-1 break-all text-[11px]">
                            {row.email || "—"}
                          </dd>
                        </div>
                      </dl>
                      <p
                        className={`mt-4 flex min-h-7 items-center gap-1.5 border-t pt-3 text-[11px] ${row.issues.length ? "semantic-warning-text" : "text-muted-foreground"}`}
                      >
                        {row.issues.length ? (
                          <>
                            <CircleAlert className="size-3 shrink-0" />
                            {row.issues.join(" · ")}
                          </>
                        ) : (
                          <>
                            <Check className="size-3 shrink-0" />
                            Schema checks passed
                          </>
                        )}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>
        </TabsContent>
        <TabsContent value="json" className="m-0 min-h-0 flex-1">
          <ScrollArea className="h-full" aria-label="Formatted JSON result">
            <pre className="data-font whitespace-pre-wrap break-all p-5 text-[11px] leading-6">
              {result
                ? adapter.formatResult(result)
                : "No completed result. Run a task or restore one from History."}
            </pre>
          </ScrollArea>
        </TabsContent>
        <TabsContent value="logs" className="m-0 min-h-0 flex-1">
          <ScrollArea className="h-full" aria-label="Run event stream">
            <div
              className="space-y-1.5 p-5 data-font text-[11px]"
              role="log"
              aria-live="polite"
              aria-relevant="additions"
            >
              {s.logs.map((log) => (
                <div
                  key={log.id}
                  className="grid grid-cols-[62px_46px_minmax(0,1fr)] items-start gap-3 py-1"
                >
                  <time
                    className="text-muted-foreground"
                    dateTime={new Date(log.timestamp).toISOString()}
                  >
                    {time(log.timestamp)}
                  </time>
                  <span className={`log-badge log-${log.level.toLowerCase()}`}>
                    {log.level}
                  </span>
                  <span className="break-words leading-5">{log.message}</span>
                </div>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </section>
  );
}
