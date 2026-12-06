import {
  Input,
  Label,
  Spinner,
  Table,
  TextField,
  type SortDescriptor,
} from "@heroui/react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Divide,
  RefreshCcw,
  Search,
} from "lucide-react";
import type { ReactNode } from "react";
import { CustomPagination } from "./CustomPagination";

export interface Column<T extends object> {
  key: string;
  label: string;
  sortable?: boolean;
  align?: "start" | "center" | "end";
  width?: string | number;
  cellRender?: (item: T, rowIndex: number) => ReactNode;
}

export interface CustomTableProps<T extends object> {
  columns: Column<T>[];
  items: T[];
  getRowId: (item: T) => string | number;
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  sortDescriptor?: SortDescriptor;
  onSortChange?: (sort: SortDescriptor) => void;
  filters?: ReactNode;
  isLoading?: boolean;
  isFetching?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  emptyContent?: string;
  ariaLabel?: string;
  pageSizeId?: string;
}

function simpleCell<T extends object>(item: T, key: string): ReactNode {
  const value: unknown = item[key as keyof T];
  if (value === null || value === undefined) return "-";
  if (typeof value === "string" || typeof value === "number") return value;
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (value instanceof Date) return value.toLocaleDateString("es-MX");
  return "-";
}

const aligns = { start: "text-left", center: "text-center", end: "text-right" };
const flexAligns = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
};

export default function CustomTable<T extends object>(
  props: CustomTableProps<T>,
) {
  const pages = Math.max(1, Math.ceil(props.totalCount / props.pageSize));
  const first =
    props.totalCount === 0 ? 0 : (props.page - 1) * props.pageSize + 1;
  const last = Math.min(props.page * props.pageSize, props.totalCount);
  const showLoading = props.isFetching || props.isLoading;

  const handleSort = (column: Column<T>) => {
    if (!column.sortable || !props.onSortChange) return;
    const ascending =
      props.sortDescriptor?.column !== column.key ||
      props.sortDescriptor.direction === "descending";
    props.onSortChange({
      column: column.key,
      direction: ascending ? "ascending" : "descending",
    });
  };

  return (
    <section className="w-full space-y-4" aria-label={props.ariaLabel}>
      {(props.onSearchChange || props.filters || props.onPageSizeChange) && (
        <div className="flex flex-col gap-3 md:flex-row md:itesm-end md:justify-between">
          <div className="flex flex-1 flex-wrap items-end gap-3">
            {props.onSearchChange && (
              <TextField
                className="w-full md:max-w-xs"
                value={props.searchValue}
                onChange={props.onSearchChange}
                fullWidth
              >
                <Label>Búscar</Label>
                <div className="relative">
                  <Search
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <Input
                    type="search"
                    placeholder={props.searchPlaceholder}
                    className="pl-10"
                  />
                </div>
              </TextField>
            )}
            {props.filters}
          </div>
          {props.onPageSizeChange && (
            <div className="flex items-center gap-2">
              <label htmlFor={props.pageSizeId} className="text-sm text-muted">
                Mostrar
              </label>
              <select
                id={props.pageSizeId}
                value={props.pageSize}
                onChange={(event) => {
                  if (props.onPageSizeChange === undefined) return;
                  props.onPageSizeChange(Number(event.target.value));
                }}
                className="rounded-lg border border-default-300 bg-background px-3 py-2 text-sm text-foreground"
              >
                {[5, 10, 20, 50].map((size) => (
                  <option value={size} key={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {props.errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-lg border border-danger p-3 text-sm text-danger"
        >
          <span>{props.errorMessage}</span>
          {props.onRetry && (
            <button
              type="button"
              onClick={props.onRetry}
              className="inline-flex items-center gap-1 underline"
            >
              <RefreshCcw size={14} /> Reintentar
            </button>
          )}
        </div>
      )}

      <div className="relative min-2-0 rounded-xl border border-default-200 bg-content1">
        {showLoading && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-20 flex items-center justify-center gap-2 bg-background/70 backdrop-blur-[1px]"
          >
            <Spinner />{" "}
            <span className="text-sm text-muted">Cargando datos...</span>
          </div>
        )}
        <Table className="w-full">
          <Table.ScrollContainer>
            <Table.Content aria-label={props.ariaLabel} className="W-full">
              <Table.Header>
                {props.columns.map((column, index) => {
                  const sorted = props.sortDescriptor?.column === column.key;
                  return (
                    <Table.Column
                      key={column.key}
                      isRowHeader={index === 0}
                      style={{ width: column.width }}
                      className={`px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted ${aligns[column.align ?? "start"]}`}
                    >
                      {column.sortable && props.onSortChange ? (
                        <button
                          type="button"
                          onClick={() => handleSort(column)}
                          aria-label={`Ordenar por ${column.label}`}
                          aria-pressed={sorted}
                          className={`flex w-full items-center gap-2 hover:text-foreground ${flexAligns[column.align ?? "start"]}`}
                        >
                          {column.label}
                          {sorted && props.sortDescriptor ? (
                            props.sortDescriptor.direction === "ascending" ? (
                              <ArrowUp size={14} />
                            ) : (
                              <ArrowDown size={14} />
                            )
                          ) : (
                            <ArrowUpDown size={14} className="opacity-40" />
                          )}
                        </button>
                      ) : (
                        column.label
                      )}
                    </Table.Column>
                  );
                })}
              </Table.Header>
              <Table.Body>
                {props.items.length ? (
                  props.items.map((item, index) => (
                    <Table.Row
                      key={props.getRowId(item)}
                      id={String(props.getRowId(item))}
                    >
                      {props.columns.map((column) => (
                        <Table.Cell
                          key={column.key}
                          className={`px-4 py-3 text-sm ${aligns[column.align ?? "start"]}`}
                        >
                          {column.cellRender
                            ? column.cellRender(item, index)
                            : simpleCell(item, column.key)}
                        </Table.Cell>
                      ))}
                    </Table.Row>
                  ))
                ) : (
                  <Table.Row id="empty-results">
                    <Table.Cell
                      colSpan={Math.max(1, props.columns.length)}
                      className="px-4 py-12 text-center text-sm text-muted"
                    >
                      {props.isLoading
                        ? "Cargando registros..."
                        : props.emptyContent}
                    </Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      </div>
      <div className="flex flex-col items-center justify-between gap-3 px-1 text-sm text-muted sm:flex-row">
        <span aria-live="polite">
          Mostrando {first}–{last} de {props.totalCount} registros
        </span>
        {props.onPageChange && props.totalCount > 0 && (
          <CustomPagination
            page={props.page}
            pages={pages}
            onPageChange={props.onPageChange}
          />
        )}
      </div>
    </section>
  );
}
