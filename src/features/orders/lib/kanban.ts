// handleKanbanDrop = soltar tarjeta en columna: valida la transición antes
// de llamar a la mutación (el backend solo permite un paso adelante, sin
// retrocesos). Devuelve true si se llamó a la mutación, false si no se
// hizo nada (sin orden, mismo estatus o salto no permitido).

import { isValidOrderMove, type Order, type OrderStatus } from "../types";

export const handleKanbanDrop = ({
  order,
  targetStatus,
  move,
}: {
  order: Order | undefined;
  targetStatus: OrderStatus;
  move: (args: { id: string; status: OrderStatus }) => void;
}): boolean => {
  if (!order) return false;
  if (order.status === targetStatus) return false;
  if (!isValidOrderMove(order.status, targetStatus)) return false;
  move({ id: order.id, status: targetStatus });
  return true;
};
