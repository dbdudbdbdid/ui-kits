import { useLayoutEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  RotateCw,
  Search,
  X,
} from "lucide-react";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Segments } from "./transitions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { adapter } from "@/services/adapter";
import type { Delivery, Snapshot, Sorting } from "@/services/contracts";
const date = (value: number) =>
  new Intl.DateTimeFormat("en-GB", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(value);
const number = (value: number) => new Intl.NumberFormat("en-US").format(value);
const columns: ColumnDef<Delivery>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Select current page"
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label={`Select ${row.original.id}`}
      />
    ),
    enableSorting: false,
  },
  {
    accessorKey: "id",
    header: "Delivery ID",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="data-font delivery-id">{row.original.id}</span>
    ),
  },
  {
    accessorKey: "endpoint",
    header: "Endpoint",
    cell: ({ row }) => (
      <div className="min-w-0">
        <button
          className="data-font endpoint block truncate text-left font-medium hover:underline"
          title={row.original.endpoint}
          aria-label={`View ${row.original.endpoint.replace(/^https?:\/\//, "")} · ${row.original.id}`}
          onClick={(event) => {
            event.stopPropagation();
            void adapter.dispatch({ type: "detail", id: row.original.id });
          }}
        >
          {row.original.endpoint.replace(/^https?:\/\//, "")}
        </button>
      </div>
    ),
  },
  {
    accessorKey: "event",
    header: "Event",
    cell: ({ row }) => (
      <span className="data-font event-value">{row.original.event}</span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={`data-font delivery-status ${row.original.status === "delivered" ? "semantic-positive" : row.original.status === "pending" ? "semantic-warning" : "semantic-negative"}`}
      >
        <span
          className={`size-1 rounded-full ${row.original.status === "delivered" ? "bg-[var(--status-online)]" : row.original.status === "pending" ? "bg-[var(--status-connecting)]" : "bg-[var(--status-offline)]"}`}
        />
        {row.original.status}
      </Badge>
    ),
  },
  {
    accessorKey: "duration",
    header: "Latency",
    cell: ({ row }) => (
      <span className="data-font text-[11px]">
        {number(row.original.duration)}{" "}
        <span className="text-muted-foreground">ms</span>
      </span>
    ),
  },
  {
    accessorKey: "attempts",
    header: "Attempts",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="data-font">
        {row.original.attempts}
        <span className="attempt-unit">
          {row.original.attempts === 1 ? " attempt" : " attempts"}
        </span>
      </span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Received",
    cell: ({ row }) => (
      <time
        className="data-font text-[10px] text-muted-foreground"
        dateTime={new Date(row.original.createdAt).toISOString()}
      >
        {date(row.original.createdAt)}
      </time>
    ),
  },
];
export function Deliveries({ snapshot: s }: { snapshot: Snapshot }) {
  const q = s.query;
  const viewport = useRef<HTMLDivElement>(null);
  const sort = q.sorting[0];
  useLayoutEffect(() => {
    if (viewport.current) viewport.current.scrollTop = 0;
  }, [q.pageIndex, q.pageSize, q.search, q.status, sort?.id, sort?.desc]);
  const table = useReactTable({
    data: s.rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
    manualFiltering: true,
    manualSorting: true,
    manualPagination: true,
    rowCount: s.matching,
    enableMultiSort: false,
    state: {
      sorting: q.sorting,
      pagination: { pageIndex: q.pageIndex, pageSize: q.pageSize },
      rowSelection: Object.fromEntries(s.selectedIds.map((id) => [id, true])),
    },
    onSortingChange: (updater) =>
      void adapter.dispatch({
        type: "query",
        value: {
          sorting: (typeof updater === "function"
            ? updater(q.sorting)
            : updater) as Sorting[],
        },
      }),
    onPaginationChange: (updater) =>
      void adapter.dispatch({
        type: "query",
        value:
          typeof updater === "function"
            ? updater({ pageIndex: q.pageIndex, pageSize: q.pageSize })
            : updater,
      }),
    onRowSelectionChange: (updater) => {
      const before = Object.fromEntries(s.selectedIds.map((id) => [id, true]));
      const selection =
        typeof updater === "function" ? updater(before) : updater;
      void adapter.dispatch({
        type: "selection",
        ids: Object.keys(selection).filter((id) => selection[id]),
      });
    },
  });
  return (
    <section
      className="deliveries panel crystal-module"
      aria-labelledby="deliveries-title"
    >
      <div className="module-heading table-heading">
        <div className="flex items-center gap-2">
          <h2 id="deliveries-title" className="text-sm font-semibold">
            Recent deliveries
          </h2>
          <Badge variant="secondary" className="data-font text-[10px]">
            {number(s.matching)}
          </Badge>
        </div>
        <div className="filters">
          <div className="search-field">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search deliveries"
              name="delivery-search"
              autoComplete="off"
              spellCheck={false}
              placeholder="Search ID, event or endpoint…"
              className="h-9 pl-9 pr-8 text-xs"
              value={q.search}
              onChange={(e) =>
                void adapter.dispatch({
                  type: "query",
                  value: { search: e.target.value },
                })
              }
            />
            {q.search && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Clear search"
                onClick={() => {
                  void adapter.dispatch({
                    type: "query",
                    value: { search: "" },
                  });
                  document
                    .querySelector<HTMLInputElement>('[name="delivery-search"]')
                    ?.focus();
                }}
              >
                <X />
              </Button>
            )}
          </div>
          <Segments
            id="status-picker"
            label="Filter delivery status"
            options={[
              { value: "all" as const, label: "All" },
              ...adapter.statuses.map((value) => ({
                value,
                label: value.charAt(0).toUpperCase() + value.slice(1),
              })),
            ]}
            value={q.status}
            onChange={(status) =>
              void adapter.dispatch({ type: "query", value: { status } })
            }
          />
        </div>
      </div>
      {!!s.selectedIds.length && (
        <div className="bulk-actions flex flex-wrap items-center gap-2">
          <span className="data-font mr-auto text-[11px]">
            {s.selectedIds.length} selected
          </span>
          <Button
            className="crystal crystal-btn"
            variant="outline"
            size="sm"
            disabled={!!s.pending || !s.retryable}
            onClick={() => void adapter.dispatch({ type: "retry" })}
          >
            <RotateCw className={s.pending === "retry" ? "animate-spin" : ""} />
            Retry selected
          </Button>
          <Button
            className="crystal crystal-btn"
            variant="outline"
            size="sm"
            onClick={() =>
              void adapter.dispatch({ type: "export", selectedOnly: true })
            }
          >
            <Download />
            Export selected
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Clear selection"
            className="crystal crystal-btn"
            onClick={() =>
              void adapter.dispatch({ type: "selection", ids: [] })
            }
          >
            <X />
          </Button>
        </div>
      )}
      <div
        ref={viewport}
        className="table-viewport"
        role="region"
        aria-label="Delivery records table"
        tabIndex={0}
      >
        <Table aria-labelledby="deliveries-title">
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    scope="col"
                    data-column={header.column.id}
                    className={`h-10 px-4 text-[11px] ${header.id === "select" ? "w-10" : ""}`}
                    aria-sort={
                      header.column.getCanSort() && header.column.getIsSorted()
                        ? header.column.getIsSorted() === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Sort by ${header.column.columnDef.header}`}
                        className="-ml-2 h-7 gap-1.5 px-2 text-[11px] text-muted-foreground"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        {header.column.getIsSorted() === "asc" ? (
                          <ArrowUp />
                        ) : header.column.getIsSorted() === "desc" ? (
                          <ArrowDown />
                        ) : (
                          <ArrowUpDown className="opacity-50" />
                        )}
                      </Button>
                    ) : (
                      flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-delivery-id={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                  tabIndex={0}
                  aria-label={`View delivery ${row.original.id}`}
                  className="cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  onClick={() =>
                    void adapter.dispatch({ type: "detail", id: row.id })
                  }
                  onKeyDown={(event) => {
                    if (
                      event.target === event.currentTarget &&
                      (event.key === "Enter" || event.key === " ")
                    ) {
                      event.preventDefault();
                      void adapter.dispatch({ type: "detail", id: row.id });
                    }
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      data-column={cell.column.id}
                      className="px-4 py-2"
                      onClick={
                        cell.column.id === "select"
                          ? (event) => event.stopPropagation()
                          : undefined
                      }
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="empty-cell text-center"
                >
                  <p className="text-sm font-medium">
                    No deliveries match these filters
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Try another ID, event type or delivery status.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="crystal crystal-btn mt-4"
                    onClick={() =>
                      void adapter.dispatch({ type: "reset-query" })
                    }
                  >
                    Reset filters
                  </Button>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="pagination">
        <span className="data-font text-[10px] text-muted-foreground">
          {s.matching ? q.pageIndex * q.pageSize + 1 : 0}–
          {Math.min((q.pageIndex + 1) * q.pageSize, s.matching)} of{" "}
          {number(s.matching)} deliveries
        </span>
        <div className="page-controls">
          <div className="page-sizes">
            <span>Rows</span>
            <Segments
              id="size-picker"
              label="Rows per page"
              options={adapter.pageSizes.map((value) => ({
                value,
                label: String(value),
              }))}
              value={q.pageSize}
              onChange={(pageSize) =>
                void adapter.dispatch({ type: "query", value: { pageSize } })
              }
            />
          </div>
          <span className="data-font text-[10px] text-muted-foreground">
            Page {q.pageIndex + 1} / {s.pageCount}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              className="crystal crystal-btn"
              aria-label="First page"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.setPageIndex(0)}
            >
              <ChevronsLeft />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              className="crystal crystal-btn"
              aria-label="Previous page"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              className="crystal crystal-btn"
              aria-label="Next page"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <ChevronRight />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              className="crystal crystal-btn"
              aria-label="Last page"
              disabled={!table.getCanNextPage()}
              onClick={() => table.setPageIndex(s.pageCount - 1)}
            >
              <ChevronsRight />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
