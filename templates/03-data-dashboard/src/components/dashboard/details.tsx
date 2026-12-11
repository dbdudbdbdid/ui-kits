import { useEffect, useRef } from "react";
import { Loader2, Save } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { adapter } from "@/services/adapter";
import type { DeliveryStatus, Snapshot } from "@/services/contracts";
export function Details({ snapshot: s }: { snapshot: Snapshot }) {
  const triggerId = useRef<string | null>(null);
  useEffect(() => {
    if (s.detail) triggerId.current = s.detail.id;
  }, [s.detail]);
  useEffect(() => {
    if (s.editError)
      document
        .getElementById(
          s.editError.includes("email")
            ? "delivery-owner"
            : "delivery-endpoint",
        )
        ?.focus();
  }, [s.editError]);
  const draft = s.draft;
  return (
    <>
      <Sheet
        open={s.ui.detailOpen}
        onOpenChange={(open) => {
          if (!open) void adapter.dispatch({ type: "close-detail" });
        }}
      >
        <SheetContent
          className="w-full sm:max-w-[460px]"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const row = triggerId.current
              ? document.querySelector<HTMLElement>(
                  `[data-delivery-id="${CSS.escape(triggerId.current)}"]`,
                )
              : null;
            (
              row ??
              document.querySelector<HTMLInputElement>(
                '[name="delivery-search"]',
              )
            )?.focus();
          }}
        >
          <SheetHeader>
            <SheetTitle>Delivery details</SheetTitle>
            <SheetDescription className="data-font">
              {s.detail?.id} · {s.detail?.event}
            </SheetDescription>
          </SheetHeader>
          {s.detail && draft && (
            <ScrollArea
              className="min-h-0 flex-1 px-4 pb-5"
              aria-label="Delivery details editor"
            >
              <dl className="mb-6 grid grid-cols-2 gap-x-4 gap-y-5 border-y py-4 text-xs">
                {[
                  [
                    "Received",
                    new Intl.DateTimeFormat("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(s.detail.createdAt),
                  ],
                  ["Region", s.detail.region],
                  ["Latency", `${s.detail.duration} ms`],
                  ["Attempts", String(s.detail.attempts)],
                ].map(([key, value]) => (
                  <div key={key}>
                    <dt className="text-[10px] text-muted-foreground">{key}</dt>
                    <dd className="data-font mt-1 text-[11px]">{value}</dd>
                  </div>
                ))}
              </dl>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void adapter.dispatch({ type: "save" });
                }}
              >
                <fieldset disabled={!!s.pending} className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="delivery-endpoint" className="text-xs">
                      Endpoint URL
                    </Label>
                    <Input
                      id="delivery-endpoint"
                      name="endpoint"
                      type="url"
                      autoComplete="off"
                      spellCheck={false}
                      value={draft.endpoint}
                      aria-invalid={s.editError.includes("endpoint")}
                      onChange={(e) =>
                        void adapter.dispatch({
                          type: "draft",
                          value: { endpoint: e.target.value },
                        })
                      }
                      className="data-font text-xs"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="delivery-owner" className="text-xs">
                      Owner email
                    </Label>
                    <Input
                      id="delivery-owner"
                      name="owner"
                      type="email"
                      autoComplete="off"
                      spellCheck={false}
                      value={draft.owner}
                      aria-invalid={s.editError.includes("email")}
                      onChange={(e) =>
                        void adapter.dispatch({
                          type: "draft",
                          value: { owner: e.target.value },
                        })
                      }
                      className="data-font text-xs"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="delivery-status" className="text-xs">
                      Delivery status
                    </Label>
                    <Select
                      value={draft.status}
                      onValueChange={(value) =>
                        void adapter.dispatch({
                          type: "draft",
                          value: { status: value as DeliveryStatus },
                        })
                      }
                    >
                      <SelectTrigger id="delivery-status" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {adapter.statuses.map((status) => (
                          <SelectItem value={status} key={status}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="delivery-notes" className="text-xs">
                      Operator notes
                    </Label>
                    <Textarea
                      id="delivery-notes"
                      name="notes"
                      maxLength={500}
                      value={draft.notes}
                      onChange={(e) =>
                        void adapter.dispatch({
                          type: "draft",
                          value: { notes: e.target.value },
                        })
                      }
                      className="min-h-28 resize-y text-xs"
                    />
                    <p className="data-font text-right text-[10px] text-muted-foreground">
                      {draft.notes.length} / 500
                    </p>
                  </div>
                  {s.editError && (
                    <p className="text-xs text-destructive" role="alert">
                      {s.editError}
                    </p>
                  )}
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={!s.ui.draftDirty || !!s.pending}
                  >
                    {s.pending === "save" ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Save />
                    )}
                    Save changes
                  </Button>
                  <p className="text-[10px] text-muted-foreground">
                    Edits apply to the local mock dataset.
                  </p>
                </fieldset>
              </form>
            </ScrollArea>
          )}
        </SheetContent>
      </Sheet>
      <AlertDialog
        open={s.ui.discardOpen}
        onOpenChange={(open) => {
          if (!open) void adapter.dispatch({ type: "discard", confirm: false });
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              Your changes to this delivery have not been saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() =>
                void adapter.dispatch({ type: "discard", confirm: false })
              }
            >
              Keep editing
            </AlertDialogCancel>
            <AlertDialogAction
              variant="secondary"
              onClick={() =>
                void adapter.dispatch({ type: "discard", confirm: true })
              }
            >
              Discard changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
