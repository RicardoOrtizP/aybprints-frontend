import { Chip } from "@heroui/react";
import {
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "../types";

export const StatusBadge = ({ status }: { status: OrderStatus }) => (
  <Chip size="sm" className={ORDER_STATUS_COLORS[status]}>
    {ORDER_STATUS_LABELS[status]}
  </Chip>
);
