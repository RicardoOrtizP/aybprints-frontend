import { Pagination, Table } from "@heroui/react";
import type { ReactNode } from "react";
import { EmptyState } from "./EmptyState";

export interface DataTableColumn<T extends object> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  align?: "left" | "center" | "right";
  className?: string;
  isRowHader?: boolean;
}

export interface DataTablePagination {
  page: number;
  totalPages: number;
  total: number;
  label: string;
  onPageChange: (page: number) => void;
}

export interface DataTableProps<T extends object> {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string;
  ariaLabel?: string;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  pagination?: DataTablePagination;
  minWidth?: string;
  emptyState?: ReactNode;
}

const alignClass = (align: DataTableColumn<object>["align"]): string => {
  if (align === "center") return "text-center";
  if (align === "right") return "text-right";
  return "text-left";
};

// getPageItems = obtenerPáginasVisibles: números de página con '…' cuando
// hay muchas. Ejemplo con 12 páginas estando en la 5:
// [1, 'ellipsis', 4, 5, 6, 'ellipsis', 12]. Con 7 o menos, salen todas.
function getPageItems(
  page: number,
  totalPages: number,
): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  // Ventana alrededor de la página actual, más la primera y la última.
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...wanted]
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);
  const out: (number | "ellipsis")[] = [];
  let previous = 0;
  for (const p of sorted) {
    if (p - previous > 1) out.push("ellipsis");
    out.push(p);
    previous = p;
  }
  return out;
}

export function DataTable<T extends object>({
  columns,
  data,
  getRowKey,
  ariaLabel = "Tabla de datos",
  isLoading = false,
  isError = false,
  errorMessage = "No se pudieron cargar los datos.",
  emptyTitle = "Sin resultados",
  emptyDescription = "No hay datos con esos filtros.",
  emptyAction,
  pagination,
  minWidth = "720px",
  emptyState,
}: DataTableProps<T>) {
  // Error: se muestra fuera de la tabla, con el mensaje que pasó la página.
  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
        {errorMessage}
      </div>
    );
  }

  // if (data && data.length === 0) {
  //   return (

  //   );
  // }
  const isEmpty = !isLoading && !isError && data.length === 0;
  return (
    <Table variant={isEmpty ? "secondary" : "primary"}>
      <Table.ScrollContainer>
        <Table.Content aria-label={ariaLabel} style={{ minWidth }}>
          <Table.Header>
            {columns.map((column, index) => (
              <Table.Column
                key={column.key}
                id={column.key}
                isRowHeader={column.isRowHader ?? index == 0}
                className={alignClass(column.align)}
              >
                {column.header}
              </Table.Column>
            ))}
          </Table.Header>
          {isLoading ? (
            <Table.Body>
              {Array.from({ length: 5 }).map((_, rowIndex) => (
                <Table.Row
                  key={`skeleton-${rowIndex}`}
                  id={`skeleton-${rowIndex}`}
                >
                  <Table.Collection items={columns}>
                    {(column) => (
                      <Table.Cell key={column.key}>
                        <div className="h-4 w-3/4 animate-pulse rounded  dark:bg-zinc-800! bg-slate-300!" />
                      </Table.Cell>
                    )}
                  </Table.Collection>
                </Table.Row>
              ))}
            </Table.Body>
          ) : (
            <Table.Body
              items={data}
              renderEmptyState={
                () => emptyState
                // <div className="px-4 py-10 text-center">
                //   <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">
                //     {emptyTitle}
                //   </p>
                //   <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
                //     {emptyDescription}
                //   </p>
                //   {emptyAction && (
                //     <div className="mt-4 flex justify-center">
                //       {emptyAction}
                //     </div>
                //   )}
                // </div>
              }
            >
              {/* {(row) => (
                <Table.Row key={getRowKey(row)} id={getRowKey(row)}>
                  <Table.Collection items={columns}>
                    {(column) => (
                      <Table.Cell
                        key={column.key}
                        className={`${alignClass(column.align)} ${column.className ?? ""}`}
                      >
                        {column.render(row)}
                      </Table.Cell>
                    )}
                  </Table.Collection>
                </Table.Row>
              )} */}
              {(row) => (
                <Table.Row key={getRowKey(row)} id={getRowKey(row)}>
                  {columns.map((column) => (
                    <Table.Cell
                      key={`${getRowKey(row)}-${column.key}`}
                      className={`${alignClass(column.align)} ${column.className ?? ""}`}
                    >
                      {column.render(row)}
                    </Table.Cell>
                  ))}
                </Table.Row>
              )}
            </Table.Body>
          )}
        </Table.Content>
      </Table.ScrollContainer>
      {pagination && !isLoading && pagination.totalPages > 1 && (
        <Table.Footer>
          <Pagination size="sm">
            <Pagination.Summary>
              Página {pagination.page} de {pagination.totalPages} ·{" "}
              {pagination.total} {pagination.label}
            </Pagination.Summary>
            <Pagination.Content>
              <Pagination.Item>
                <Pagination.Previous
                  isDisabled={pagination.page <= 1}
                  onPress={() => pagination.onPageChange(pagination.page - 1)}
                >
                  <Pagination.PreviousIcon />
                  Anterior
                </Pagination.Previous>
              </Pagination.Item>
              {getPageItems(pagination.page, pagination.totalPages).map(
                (item, i) => (
                  <Pagination.Item
                    key={item === "ellipsis" ? `ellipsis-${i}` : item}
                  >
                    {item === "ellipsis" ? (
                      <Pagination.Ellipsis />
                    ) : (
                      <Pagination.Link
                        isActive={item === pagination.page}
                        onPress={() => pagination.onPageChange(item)}
                      >
                        {item}
                      </Pagination.Link>
                    )}
                  </Pagination.Item>
                ),
              )}
              <Pagination.Item>
                <Pagination.Next
                  isDisabled={pagination.page >= pagination.totalPages}
                  onPress={() => pagination.onPageChange(pagination.page + 1)}
                >
                  Siguiente
                  <Pagination.NextIcon />
                </Pagination.Next>
              </Pagination.Item>
            </Pagination.Content>
          </Pagination>
        </Table.Footer>
      )}
    </Table>
  );
}
