export type ThemePack = "obsidian" | "editorial" | "swiss";
export type DeliveryStatus = "delivered" | "pending" | "failed";
export type TimeRange = "7d" | "30d" | "90d";
export type SortKey =
  "endpoint" | "event" | "status" | "duration" | "createdAt";
export interface Sorting {
  id: SortKey;
  desc: boolean;
}
export interface Delivery {
  id: string;
  endpoint: string;
  event: string;
  status: DeliveryStatus;
  duration: number;
  attempts: number;
  region: string;
  owner: string;
  notes: string;
  createdAt: number;
}
export interface DeliveryDraft {
  endpoint: string;
  owner: string;
  status: DeliveryStatus;
  notes: string;
}
export interface TrendPoint {
  date: number;
  delivered: number;
  failed: number;
  latency: number;
  routes: number;
}
export interface Metric {
  key: "volume" | "rate" | "latency" | "routes";
  label: string;
  value: number;
  unit: string;
  change: number;
  positive: boolean;
  history: { value: number }[];
}
export interface Query {
  search: string;
  status: "all" | DeliveryStatus;
  sorting: Sorting[];
  pageIndex: number;
  pageSize: number;
}
export interface Snapshot {
  theme: ThemePack;
  range: TimeRange;
  trend: TrendPoint[];
  metrics: Metric[];
  rows: Delivery[];
  total: number;
  matching: number;
  query: Query;
  pageCount: number;
  selectedIds: string[];
  retryable: number;
  detail: Delivery | null;
  draft: DeliveryDraft | null;
  editError: string;
  error: string;
  notice: string;
  pending: "" | "refresh" | "retry" | "save";
  updatedAt: number;
  ui: {
    sidebarOpen: boolean;
    detailOpen: boolean;
    discardOpen: boolean;
    draftDirty: boolean;
  };
}
export type Action =
  | { type: "theme"; value: ThemePack }
  | { type: "sidebar"; value: boolean }
  | { type: "range"; value: TimeRange }
  | { type: "query"; value: Partial<Query> }
  | { type: "reset-query" }
  | { type: "selection"; ids: string[] }
  | { type: "detail"; id: string }
  | { type: "close-detail" }
  | { type: "discard"; confirm: boolean }
  | { type: "draft"; value: Partial<DeliveryDraft> }
  | { type: "save" }
  | { type: "retry" }
  | { type: "refresh" }
  | { type: "export"; selectedOnly?: boolean }
  | { type: "dismiss" };
export interface DashboardAdapter {
  pageSizes: readonly number[];
  statuses: readonly DeliveryStatus[];
  ranges: readonly { value: TimeRange; label: string }[];
  getSnapshot(): Snapshot;
  subscribe(listener: () => void): () => void;
  dispatch(action: Action, signal?: AbortSignal): Promise<void>;
  refresh(signal?: AbortSignal): Promise<void>;
  save(signal?: AbortSignal): Promise<Delivery>;
  retry(signal?: AbortSignal): Promise<number>;
  exportCsv(selectedOnly?: boolean): string;
}
