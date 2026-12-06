import type { KanbanColumn, MoveCardParams } from "./kanban.types";

export function moveCard(
  columns: KanbanColumn[],
  { cardId, sourceColumnId, destinationColumnId }: MoveCardParams,
): KanbanColumn[] {
  if (sourceColumnId === destinationColumnId) {
    return columns;
  }

  const sourceColumn = columns.find((column) => column.id === sourceColumnId);

  const destinationColumn = columns.find(
    (column) => column.id === destinationColumnId,
  );

  if (!sourceColumn || !destinationColumn) {
    return columns;
  }

  const card = sourceColumn.cards.find((card) => card.id === cardId);

  if (!card) {
    return columns;
  }

  return columns.map((column) => {
    if (column.id === sourceColumnId) {
      return {
        ...column,
        cards: column.cards.filter((card) => card.id !== cardId),
      };
    }

    if (column.id === destinationColumnId) {
      return {
        ...column,
        cards: [...column.cards, card],
      };
    }

    return column;
  });
}
