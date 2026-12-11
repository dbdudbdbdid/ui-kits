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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { adapter } from "@/services/adapter";
import type { Delivery, Query, Snapshot, Sorting } from "@/services/contracts";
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
    accessorKey: "endpoint",
    header: "Endpoint",
    cell: ({ row }) => (
      <div className="min-w-0">
        <button
          className="data-font block max-w-[270px] truncate rounded-sm text-left text-[11px] leading-4 font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`View ${row.original.endpoint.replace(/^https?:\/\//, "")} · ${row.original.id}`}
          onClick={(event) => {
            event.stopPropagation();
            void adapter.dispatch({ type: "detail", id: row.original.id });
          }}
        >
          {row.original.endpoint.replace(/^https?:\/\//, "")}
        </button>
        <p className="data-font mt-0.5 text-[10px] leading-3 text-muted-foreground">
          {row.original.id}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "event",
    header: "Event",
    cell: ({ row }) => (
      <span className="data-font text-[11px]">{row.original.event}</span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Badge
        variant="outline"
        className={`data-font text-[10px] ${row.original.status === "delivered" ? "semantic-positive" : row.original.status === "pending" ? "semantic-warning" : "semantic-negative"}`}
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
      <span className="data-font text-[11px]">{row.original.attempts}</span>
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
      className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-xs"
      aria-labelledby="deliveries-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 id="deliveries-title" className="text-sm font-semibold">
            Recent deliveries
          </h2>
          <Badge variant="secondary" className="data-font text-[10px]">
            {number(s.matching)}
          </Badge>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-56">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-muted-foreground" />
            <Input
              aria-label="Search deliveries"
              name="delivery-search"
              autoComplete="off"
              spellCheck={false}
              placeholder="Search ID, event or endpoint…"
              className="h-8 pl-8 text-xs"
              value={q.search}
              onChange={(e) =>
                void adapter.dispatch({
                  type: "query",
                  value: { search: e.target.value },
                })
              }
            />
          </div>
          <Select
            value={q.status}
            onValueChange={(value) =>
              void adapter.dispatch({
                type: "query",
                value: { status: value as Query["status"] },
              })
            }
          >
            <SelectTrigger
              className="h-8 w-[138px] text-xs"
              aria-label="Filter delivery status"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {adapter.statuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {!!s.selectedIds.length && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/30 px-4 py-2">
          <span className="data-font mr-auto text-[11px]">
            {s.selectedIds.length} selected
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!!s.pending || !s.retryable}
            onClick={() => void adapter.dispatch({ type: "retry" })}
          >
            <RotateCw className={s.pending === "retry" ? "animate-spin" : ""} />
            Retry selected
          </Button>
          <Button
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
            onClick={() =>
              void adapter.dispatch({ type: "selection", ids: [] })
            }
          >
            <X />
          </Button>
        </div>
      )}
      <div
        className="overflow-x-auto"
        role="region"
        aria-label="Delivery records table"
        tabIndex={0}
      >
        <Table className="min-w-[880px]">
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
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
                  className="h-44 text-center"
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
                    className="mt-4"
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
        <span className="data-font text-[10px] text-muted-foreground">
          {s.matching ? q.pageIndex * q.pageSize + 1 : 0}–
          {Math.min((q.pageIndex + 1) * q.pageSize, s.matching)} of{" "}
          {number(s.matching)} deliveries
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={String(q.pageSize)}
            onValueChange={(value) =>
              void adapter.dispatch({
                type: "query",
                value: { pageSize: Number(value) },
              })
            }
          >
            <SelectTrigger
              className="h-7 w-[88px] data-font text-[10px]"
              aria-label="Rows per page"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {adapter.pageSizes.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size} rows
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="data-font text-[10px] text-muted-foreground">
            Page {q.pageIndex + 1} / {s.pageCount}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="First page"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.setPageIndex(0)}
            >
              <ChevronsLeft />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Previous page"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Next page"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              <ChevronRight />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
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
