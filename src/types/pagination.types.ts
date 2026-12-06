export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    offset: number;
    limit: number;
  };
}

export interface TableQueryParams {
  offset: number;
  limit: number;
  search: string;
  sortBy: string;
  sortOrder: "ASC" | "DESC";
}

export function normalizePagination(
  params: Partial<TableQueryParams>,
): TableQueryParams {
  const offset = Number(params.offset ?? 0);
  const limit = Number(params.limit ?? 10);
  return {
    offset: Number.isSafeInteger(offset) && offset >= 0 ? offset : 0,
    limit:
      Number.isSafeInteger(limit) && limit >= 1 ? Math.min(limit, 100) : 10,
    search: String(params.search ?? "").trim(),
    sortBy: String(params.sortBy ?? "createdAt"),
    sortOrder: params.sortOrder === "ASC" ? "ASC" : "DESC",
  };
}

export function paginateRows<T>(
  rows: T[],
  params: TableQueryParams,
): PaginatedResponse<T> {
  return {
    data: rows.slice(params.offset, params.offset + params.limit),
    meta: { total: rows.length, offset: params.offset, limit: params.limit },
  };
}
