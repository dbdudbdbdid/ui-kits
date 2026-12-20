import {
  Check,
  CircleAlert,
  Copy,
  Download,
  FileJson,
  ListChecks,
  Terminal,
  Workflow,
  Layers,
  Clock3,
  CircleCheck,
  TriangleAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plate } from "./transitions";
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

const money = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const views = [
  { value: "results", label: "Records", Icon: ListChecks },
  { value: "json", label: "JSON", Icon: FileJson },
  { value: "logs", label: "Run logs", Icon: Terminal },
] as const;

export function Output({ snapshot: s }: { snapshot: Snapshot }) {
  const result = s.result;
  return (
    <section className="output" aria-label="Task output">
      <div className="module-heading panel crystal-module">
        <div className="flex items-center gap-3 min-w-0">
          <h2>Execution output</h2>
          <Badge className="data-font run-id" variant="outline">
            {result?.id ??
              (s.status === "running" ? "Processing" : "No result")}
          </Badge>
        </div>
        <div className="output-actions flex gap-2">
          <Button
            className="crystal crystal-btn"
            variant="outline"
            size="sm"
            disabled={!result}
            onClick={() => void adapter.dispatch({ type: "copy" })}
            aria-label="Copy"
          >
            <Copy />
            <span>Copy</span>
          </Button>
          <Button
            className="crystal crystal-btn"
            variant="outline"
            size="sm"
            disabled={!result}
            onClick={() => void adapter.dispatch({ type: "export" })}
            aria-label="Export JSON"
          >
            <Download />
            <span>Export JSON</span>
          </Button>
        </div>
      </div>
      <div className="metrics">
        {[
          { label: "Records processed", value: result?.total, Icon: Layers },
          { label: "Valid records", value: result?.valid, Icon: CircleCheck },
          { label: "Warnings", value: result?.warnings, Icon: TriangleAlert },
          {
            label: "Execution time",
            value: s.elapsed,
            unit: "ms",
            Icon: Clock3,
          },
        ].map(({ label, value, unit, Icon }) => (
          <div key={label} className="metric crystal-module">
            <p className="text-muted-foreground">{label}</p>
            <div className="reading data-font">
              <span>{value === undefined ? "—" : number(value)}</span>
              {unit && (
                <span className="text-xs text-muted-foreground">{unit}</span>
              )}
            </div>
            <Icon aria-hidden className="size-4 text-muted-foreground" />
          </div>
        ))}
      </div>
      {s.status === "running" && (
        <div className="space-y-2 panel crystal-module px-5 py-3" role="status">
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
        className="output-views"
      >
        <div className="view-bar panel crystal-module">
          <TabsList className="segment graph-tabs" aria-label="Output format">
            {views.map(({ value, label, Icon }) => (
              <TabsTrigger key={value} value={value}>
                <Plate id="output-tabs" active={s.ui.tab === value} />
                <Icon />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {result && (
            <span
              className="batch-name data-font truncate text-muted-foreground"
              title={result.name}
            >
              {result.name}
            </span>
          )}
        </div>
        <TabsContent value="results" className="m-0 min-h-0 flex-1">
          {!result ? (
            <div className="empty-state panel crystal-module h-full flex flex-col items-center justify-center gap-3 p-5 text-center">
              <Workflow className="size-6 text-muted-foreground" />
              <h3 className="text-sm font-medium">
                {s.status === "running"
                  ? "Processing event batch…"
                  : s.status === "failed"
                    ? "Fix the input and run again"
                    : "No result to display"}
              </h3>
              <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                {s.status === "failed"
                  ? s.error
                  : "Previous results remain available in History."}
              </p>
            </div>
          ) : (
            <ScrollArea
              className="h-full record-scroll"
              aria-label="Structured records"
            >
              <div className="record-grid">
                {result.records.map((row, index) => (
                  <Card
                    key={row.id + "-" + index}
                    className="record panel crystal-module"
                  >
                    <CardContent>
                      <div className="flex items-center justify-between gap-3">
                        <span
                          title={row.id}
                          className="record-id data-font min-w-0 truncate"
                        >
                          {row.id}
                        </span>
                        <Badge
                          variant="outline"
                          className={`data-font record-status ${row.status === "valid" ? "semantic-positive" : "semantic-warning"}`}
                        >
                          {row.status === "valid" ? <Check /> : <CircleAlert />}
                          {row.status}
                        </Badge>
                      </div>
                      <div className="record-body">
                        <h3 className="event-name data-font">
                          {row.event || "Missing event type"}
                        </h3>
                        <dl>
                          <div>
                            <dt>Amount</dt>
                            <dd className="data-font amount">
                              {money.format(row.amount)}{" "}
                              <span>{row.currency}</span>
                            </dd>
                          </div>
                          <div>
                            <dt>Contact</dt>
                            <dd className="data-font">{row.email || "—"}</dd>
                          </div>
                        </dl>
                      </div>
                      <p
                        className={`validation ${row.issues.length ? "semantic-warning-text" : "text-muted-foreground"}`}
                      >
                        {row.issues.length ? (
                          <>
                            <CircleAlert />
                            {row.issues.join(" · ")}
                          </>
                        ) : (
                          <>
                            <Check />
                            Schema checks passed
                          </>
                        )}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </TabsContent>
        <TabsContent
          value="json"
          className="panel crystal-module m-0 min-h-0 flex-1"
        >
          <ScrollArea className="h-full" aria-label="Formatted JSON result">
            <pre className="json-code data-font whitespace-pre-wrap break-all p-5 text-xs">
              {result
                ? adapter.formatResult(result)
                : "No completed result. Run a task or restore one from History."}
            </pre>
          </ScrollArea>
        </TabsContent>
        <TabsContent
          value="logs"
          className="panel crystal-module m-0 min-h-0 flex-1"
        >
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
                  className="grid grid-cols-[56px_40px_minmax(0,1fr)] items-baseline gap-2 py-1"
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
                  <span className="log-message">{log.message}</span>
                </div>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </section>
  );
}
