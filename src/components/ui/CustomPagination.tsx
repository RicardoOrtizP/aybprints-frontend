import { Pagination } from "@heroui/react";
import { Fragment } from "react/jsx-runtime";

export interface CustomPaginationProps {
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
}

export function CustomPagination({
  page,
  pages,
  onPageChange,
}: CustomPaginationProps) {
  const visiblePages = Array.from(new Set([1, page - 1, page, page + 1, pages]))
    .filter((candidate) => candidate >= 1 && candidate <= pages)
    .sort((a, b) => a - b);
  const change = (next: number) => {
    if (next >= 1 && next <= pages && next !== page) onPageChange(next);
  };

  return (
    <Pagination className="justify-center">
      <Pagination.Content className="gap-1">
        <Pagination.Item>
          <Pagination.Previous
            isDisabled={page <= 1}
            onPress={() => change(page - 1)}
            aria-label="Página anterior"
          >
            <Pagination.PreviousIcon />
          </Pagination.Previous>
        </Pagination.Item>
        {visiblePages.map((value, i) => (
          <Fragment key={value}>
            {i > 0 && value - visiblePages[i - 1] > 1 && (
              <Pagination.Item>
                <Pagination.Ellipsis />
              </Pagination.Item>
            )}
            <Pagination.Item>
              <Pagination.Link
                isActive={value === page}
                onPress={() => change(value)}
              >
                {value}
              </Pagination.Link>
            </Pagination.Item>
          </Fragment>
        ))}
        <Pagination.Item>
          <Pagination.Next
            isDisabled={page >= pages}
            onPress={() => change(page + 1)}
            aria-label="Página siguiente"
          >
            <Pagination.NextIcon />
          </Pagination.Next>
        </Pagination.Item>
      </Pagination.Content>
    </Pagination>
  );
}
