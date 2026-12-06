import {
  Badge,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@heroui/react";
import { Bell } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  useNotificationStore,
  useUnreadNotificationsCount,
} from "../store/notification-store";
import { formatDateTime, formatMoney } from "../../../lib/format";

export const NotificationBell = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const notifications = useNotificationStore((s) => s.notifications);
  const unreadCount = useUnreadNotificationsCount();
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);

  const openOrder = (orderId: string) => {
    markAsRead(orderId);
    setOpen(false);
    navigate(`/ordenes/${orderId}`);
  };

  return (
    <Popover isOpen={open} onOpenChange={setOpen}>
      <PopoverTrigger>
        <Button
          isIconOnly
          variant="ghost"
          aria-label="Notificaciones de entregas"
        >
          <Badge.Anchor>
            <Bell size={18} />
            <Badge color="danger" size="sm" placement="bottom-right">
              10
            </Badge>
          </Badge.Anchor>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0">
        <div className="flex w-full flex-col">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <span className="text-sm font-semibold">Entregas</span>
            <Button
              size="sm"
              variant="ghost"
              isDisabled={unreadCount === 0}
              onPress={markAllAsRead}
            >
              Marcar todas como leídas
            </Button>
          </div>
          {notifications.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-500">
              Sin notificaciones de entregas todavía.
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <li
                  key={`${n.orderId}-${n.deliveredAt}`}
                  className="border-b last:border-0"
                >
                  <button
                    type="button"
                    onClick={() => openOrder(n.orderId)}
                    className={`flex w-full flex-col gap-0.5 px-4 py-3 text-left text-sm hover:bg-slate-50 ${n.read ? "" : "bg-blue-50/50"}`}
                  >
                    <span className="font-semibold">
                      Pedido {n.folio} entregado
                    </span>
                    <span className="text-slate-600">
                      {n.customerName} {formatMoney(n.totalCents)}
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatDateTime(n.deliveredAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
