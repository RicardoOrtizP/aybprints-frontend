import { useEffect, useRef, useState } from "react";

import { dropTargetForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";

import { KanbanCard } from "./KanbanCard";

import type { KanbanColumn as KanbanColumnType } from "../kanban.types";
import {
  isValidOrderMove,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  type Order,
  type OrderStatus,
} from "../../orders/types";
import { AnimatePresence } from "framer-motion";

interface KanbanColumnProps {
  status: OrderStatus;
  orders: Order[];
  // draggingStatus = estatus de la orden que se está arrastrando (null si
  // no hay arrastre): la columna se atenúa si no es un destino válido.
  draggingStatus: OrderStatus | null;
  onMove: (order: Order, nextStatus: OrderStatus) => void;
  onDropOrder: (orderId: string, targetStatus: OrderStatus) => void;
}
export function KanbanColumn({
  status,
  orders,
  draggingStatus,
  onMove,
  onDropOrder,
}: KanbanColumnProps) {
  const columnRef = useRef<HTMLDivElement>(null);
  const [isDraggedOver, setIsDraggedOver] = useState(false);
  const isValidTarget =
    draggingStatus !== null && isValidOrderMove(draggingStatus, status);

  const onDropRef = useRef(onDropOrder);
  onDropRef.current = onDropOrder;

  useEffect(() => {
    const el = columnRef.current;
    if (!el) return;

    return dropTargetForElements({
      element: el,
      getData: () => ({ status }),
      canDrop: ({ source }) => {
        const from = source.data.status as OrderStatus | undefined;
        return !!from && isValidOrderMove(from, status);
      },
      onDragEnter: () => setIsDraggedOver(true),
      onDragLeave: () => setIsDraggedOver(false),
      onDrop: ({ source }) => {
        setIsDraggedOver(false);
        onDropRef.current(String(source.data.orderId), status);
      },
    });
  }, [status]);

  return (
    <div
      ref={columnRef}
      data-column={status}
      className={`flex min-w-64 h-full min-h-64 flex-col gap-2 rounded-xl border p-2 ${
        isDraggedOver && isValidTarget
          ? "border-green-500 bg-green-50/50 dark:bg-green-700/60"
          : draggingStatus !== null && !isValidTarget
            ? "border-slate-700 bg-slate-300 dark:bg-slate-800/80 opacity-60"
            : "border-slate-200 dark:border-zinc-700 dark:bg-zinc-900/60 bg-slate-200/50"
      }`}
    >
      <div
        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm font-semibold ${ORDER_STATUS_COLORS[status]}`}
      >
        <span>{ORDER_STATUS_LABELS[status]}</span>
        <span>{orders.length}</span>
      </div>
      <div
        data-cards={status}
        className="flex max-h-[70vh] flex-col gap-2 overflow-y-auto pr-1"
      >
        <AnimatePresence>
          {orders.map((o, i) => (
            <KanbanCard key={o.id} order={o} index={i} onMove={onMove} />
          ))}
        </AnimatePresence>
        {isDraggedOver && isValidTarget && (
          // Placeholder de destino: dónde caerá la tarjeta al soltar.
          <div
            data-placeholder="drop"
            className="rounded-xl border-2 border-dashed border-green-500 dark:bg-green-50/80 bg-green-50 p-3 text-center text-xs font-medium text-green-700"
          >
            Soltar aquí para mover a {ORDER_STATUS_LABELS[status]}
          </div>
        )}
        {orders.length === 0 && !(isDraggedOver && isValidTarget) && (
          <p className="py-6 text-center text-xs text-slate-400">Sin órdenes</p>
        )}
      </div>
    </div>
  );
}
