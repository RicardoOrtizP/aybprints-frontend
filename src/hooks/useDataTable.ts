import type { SortDescriptor } from "@heroui/react";
import { useMemo, useState } from "react";
import { useDebounce } from "./useDebounce";
import type { TableQueryParams } from "../types/pagination.types";

interface TableOptions {
  initialPageSize?: number;
  initialSortBy?: string;
  initialSortDirection?: SortDescriptor["direction"];
  debounceMs?: number;
}

export function useDataTable({
  initialPageSize = 10,
  initialSortBy = "createdAt",
  initialSortDirection = "descending",
  debounceMs = 400,
}: TableOptions = {}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [search, setSearchState] = useState("");
  const [sortDescriptor, setSortDescriptorState] = useState<SortDescriptor>({
    column: initialSortBy,
    direction: initialSortDirection,
  });
  const debouncedSearch = useDebounce(search, debounceMs);

  const setSearch = (value: string) => {
    setSearchState(value);
    setPage(1);
  };

  const setPageSize = (value: number) => {
    setPageSizeState(value);
    setPage(1);
  };
  const setSortDescriptor = (value: SortDescriptor) => {
    setSortDescriptor(value);
    setPage(1);
  };

  const queryParams = useMemo<TableQueryParams>(
    () => ({
      offset: (page - 1) * pageSize,
      limit: pageSize,
      search: debouncedSearch.trim(),
      sortBy: String(sortDescriptor.column),
      sortOrder: sortDescriptor.direction === "ascending" ? "ASC" : "DESC",
    }),
    [page, pageSize, debouncedSearch, sortDescriptor],
  );

  return {
    page,
    pageSize,
    search,
    sortDescriptor,
    queryParams,
    setPage,
    setPageSize,
    setSearch,
    setSortDescriptor,
    reset: () => {
      setPage(1);
      setPageSizeState(initialPageSize);
      setSearchState("");
      setSortDescriptorState({
        column: initialSortBy,
        direction: initialSortDirection,
      });
    },
  };
}
