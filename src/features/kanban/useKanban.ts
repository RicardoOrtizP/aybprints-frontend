import { useCallback, useState } from "react";

import { moveCard } from "./kanban.utils";

import type { KanbanColumn } from "./kanban.types";

export function useKanban(initialColumns: KanbanColumn[]) {
  const [columns, setColumns] = useState(initialColumns);

  const handleMoveCard = useCallback(
    (cardId: string, sourceColumnId: string, destinationColumnId: string) => {
      setColumns((currentColumns) =>
        moveCard(currentColumns, {
          cardId,
          sourceColumnId,
          destinationColumnId,
        }),
      );
    },
    [],
  );

  return {
    columns,
    moveCard: handleMoveCard,
  };
}
