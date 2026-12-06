import { useEffect, useRef, useState } from "react";
import { draggable } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import type { Order, OrderStatus } from "../../orders/types";
import {
  Calendar,
  EllipsisVertical,
  GripVertical,
  MenuIcon,
} from "lucide-react";
import { formatDate, formatMoney, isOverdue } from "../../../lib/format";
import { Button } from "@heroui/react";

interface KanbanCardProps {
  order: Order;
  index: number;
  onMove: (order: Order, nextStatus: OrderStatus) => void;
}

export const KanbanCard = ({ order, index, onMove }: KanbanCardProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const el = ref.current;
    const handle = handleRef.current;
    if (!el || !handle) return;

    return draggable({
      element: el,
      dragHandle: handle,
      getInitialData: () => ({ orderId: order.id, status: order.status }),
      onDragStart: () => setIsDragging(true),
      onDrop: () => setIsDragging(false),
    });
  }, [order.id, order.status]);

  const totalPieces = order.items.reduce((acc, item) => acc + item.quantity, 0);

  const overdue =
    isOverdue(order.expectedDeliveryDate) &&
    order.status !== "ENTREGADO" &&
    order.status !== "CANCELADO";

  return (
    <div ref={ref} data-order-id={order.id}>
      <div>
        <div className="shadow-none bg-white dark:bg-zinc-900 dark:border-zinc-800 border rounded-xl ">
          <div className="flex flex-col gap-1 p-1">
            {/* Encabezado */}
            <div className="flex items-center gap-1 min-w-0">
              <div
                ref={handleRef}
                data-drag-handle
                title="Arrastrar para mover"
                className="cursor-grab text-muted active:cursor-grabbing"
              >
                <GripVertical size={14} />
              </div>
              <span className="text-[11px] font-semibold tracking-tight text-slate-500 dark:text-zinc-300">
                {order.folio}
              </span>
              <span className="ml-auto text-sm font-bold">
                <Button size="sm" isIconOnly variant="ghost">
                  <EllipsisVertical size={14} />
                </Button>
              </span>
            </div>
            {/* Nombre del cliente */}
            <div className="flex items-center justify-between gap-2 min-w-0 px-2">
              <h2 className="text-[13.5px] font-semibold text-slate-900 dark:text-zinc-300 leading-tight truncate">
                {order.customer.name}
              </h2>
              <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-300 shrink-0">
                {totalPieces} pza(s)
              </span>
            </div>
            {/* Articulos de la orden */}
            <div className="flex flex-wrap items-center gap-1">
              <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white dark:bg-zinc-600/70 border dark:border-zinc-700! border-slate-200! text-[11px] text-slate-700 dark:text-zinc-200 leading-tight">
                <span className="font-semibold text-slate-500 dark:text-zinc-400">
                  {order.items[0].quantity} x
                </span>
                <span>{order.items[0].name}</span>
              </div>

              {order.items.length > 1 && (
                <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-600/70 border border-slate-200! dark:border-zinc-700! text-[11px] font-medium text-slate-600 dark:text-zinc-300 leading-tight">
                  <span>+{order.items.length - 1} más</span>
                </div>
              )}
            </div>
            {/* Divider + fecha de entrega e indicador de retraso */}
            <div className="flex items-center justify-between gap-2 pt-2 px-1 border-t border-slate-200! dark:border-zinc-800!">
              <div className="inline-flex items-center gap-1 5 text-zinc-400 dark:text-zinc-400">
                <Calendar size={14} />
                <span className="text-[11px] font-semibold">
                  Entrega {formatDate(order.expectedDeliveryDate)}
                </span>
              </div>
              {/* Indicador de retraso */}
              {overdue && (
                <div className="inline-flex items-center gap-1 h-5 px-2 rounded-full bg-red-50 dark:bg-red-400/15 border border-red-200 dark:border-red-500/50 dark:text-red-400/90 text-red-600 text-[11px] font-semibold leading-none cursor-pointer">
                  Retrasda
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
