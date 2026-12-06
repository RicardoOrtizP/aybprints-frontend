import { Link } from "react-router-dom";
import { formatDate, formatMoney, isOverdue } from "../../../lib/format";
import {
  KANBAN_STATUSES,
  ORDER_STATUS_LABELS,
  type Order,
  type OrderStatus,
} from "../types";
import { StatusBadge } from "./StatusBadge";
import { Button, ListBox, Select } from "@heroui/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  order: Order;
}

// Tarjeta de orden para el kanban y la lista
export const OrderCard = ({ order }: Props) => {
  const overdue =
    isOverdue(order.expectedDeliveryDate) &&
    order.status !== "ENTREGADO" &&
    order.status !== "CANCELADO";

  return (
    <div className="w-full rounded-xl border border-slate-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start justify-between gap-2 ">
        <Link
          to={`/ordens/${order.id}`}
          className="font-bold text-slate-900 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-500"
        >
          {order.folio}
        </Link>
        <StatusBadge status={order.status} />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-900 dark:text-slate-200">
          {order.customer?.name ?? "Sin cliente"}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-300">
          {order.customer?.phone ?? ""}
        </p>
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-300">
        {order.items.length} articulo(s)
      </p>
      <p className="text-sm text-slate-500 dark:text-slate-300">
        {order.items[0].name}
      </p>
      <div className="flex justify-between text-sm">
        <span className="font-semibold text-slate-500 dark:text-slate-300">
          Total
        </span>
        <span className="font-bold text:slate-500 dark:text-slate-300">
          {formatMoney(order.totalCents)}
        </span>
      </div>
      <div className="flex justify-between text-sm">
        <span className="font-semibold text-slate-500 dark:text-slate-300">
          Saldo
        </span>
        <span
          className={
            order.balanceCents > 0
              ? "font-bold text-amber-700"
              : "font-bold text-slate-500 dark:text-slate-300"
          }
        >
          {formatMoney(order.balanceCents)}
        </span>
      </div>
      <p
        className={`text-xs ${overdue ? "font-semibold text-red-600" : "text-slate-500"}`}
      >
        Entrega: {formatDate(order.expectedDeliveryDate)}
        {overdue ? " • Vencida" : ""}
      </p>
    </div>
  );
};
