export interface KanbanCard {
  id: string;
  folio: string;
  customer: string;
  description: string;
  createdAt: string;
  deliveryDate: string;
}

export interface KanbanColumn {
  id: string;
  title: string;
  cards: KanbanCard[];
}

export interface MoveCardParams {
  cardId: string;
  sourceColumnId: string;
  destinationColumnId: string;
}
