import {
  Badge,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@heroui/react";
import { Bell, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatDateTime, formatMoney } from "../../../lib/format";
import { useNotificationsStore, useUnreadNotificationsCount } from "../store";
import { useStockNotifications } from "../queries";
import {
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
} from "../mutations";

export const NotificationBell = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  // Entregas: del store local (socket + localStorage).
  const deliveries = useNotificationsStore((s) => s.notifications);
  const unreadDeliveriesCount = useUnreadNotificationsCount();
  const markDeliveryAsRead = useNotificationsStore((s) => s.markAsRead);
  const markAllDeliveriesAsRead = useNotificationsStore((s) => s.markAllAsRead);
  // Faltantes: del backend (solo sin ver; al marcar vista desaparecen).
  const { data: shortages = [] } = useStockNotifications();
  const markShortageAsRead = useMarkNotificationAsRead();
  const markAllShortagesAsRead = useMarkAllNotificationsAsRead();

  // totalCount = total del badge: faltantes sin ver + entregas sin leer.
  const totalCount = shortages.length + unreadDeliveriesCount;
  const isEmpty = shortages.length === 0 && deliveries.length === 0;

  // openOrder = abrirPedido: marca la entrega como leída, cierra el
  // desplegable y navega al detalle del pedido.
  const openOrder = (orderId: string) => {
    markDeliveryAsRead(orderId);
    setOpen(false);
    navigate(`/imprenta/ordenes/${orderId}`);
  };

  // markAllAsSeen = marcarTodasComoVistas: los faltantes se marcan en el
  // backend (desaparecen para todos) y las entregas en el store local.
  const markAllAsSeen = () => {
    if (shortages.length > 0) {
      markAllShortagesAsRead.mutate();
    }
    markAllDeliveriesAsRead();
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
            {totalCount > 0 && (
              <Badge color="danger" size="sm">
                {totalCount}
              </Badge>
            )}
          </Badge.Anchor>
        </Button>
      </PopoverTrigger>
      <PopoverContent placement="bottom end" className="w-80 p-0">
        <Popover.Dialog aria-label="Notificaciones" className="outline-none">
          <div className="flex w-full flex-col">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <span className="text-sm font-semibold">Notificaciones</span>
              <Button
                size="sm"
                variant="ghost"
                isDisabled={
                  totalCount === 0 || markAllShortagesAsRead.isPending
                }
                onPress={markAllAsSeen}
              >
                Marcar todas como vistas
              </Button>
            </div>
            {isEmpty ? (
              <p className="px-4 py-6 text-sm text-muted">
                Sin notificaciones todavía.
              </p>
            ) : (
              <ul className="max-h-96 overflow-y-auto">
                {/* Faltantes de stock primero: son los que piden acción. */}
                {shortages.map((n) => (
                  <li key={n.id} className="border-b last:border-0">
                    <div className="flex gap-2 px-4 py-3 text-sm">
                      <TriangleAlert
                        size={16}
                        className="mt-0.5 shrink-0 text-amber-500"
                      />
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-semibold">{n.message}</span>
                        <span className="text-xs text-muted">
                          Pedido {n.folio} • {formatDateTime(n.createdAt)}
                        </span>
                        <div>
                          <Button
                            size="sm"
                            variant="ghost"
                            isDisabled={
                              markShortageAsRead.isPending &&
                              markShortageAsRead.variables === n.id
                            }
                            onPress={() => markShortageAsRead.mutate(n.id)}
                          >
                            Marcar como vista
                          </Button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
                {/* Entregas después: clic navega al detalle del pedido. */}
                {deliveries.map((n) => (
                  <li
                    key={`${n.orderId}-${n.deliveredAt}`}
                    className="border-b last:border-0"
                  >
                    <button
                      type="button"
                      onClick={() => openOrder(n.orderId)}
                      className={`flex w-full flex-col gap-0.5 px-4 py-3 text-left text-sm hover:bg-surface-secondary ${
                        n.read ? "" : "bg-blue-50/60"
                      }`}
                    >
                      <span className="font-semibold">
                        Pedido {n.folio} entregado
                      </span>
                      <span className="text-muted">
                        {n.customerName} • {formatMoney(n.totalCents)}
                      </span>
                      <span className="text-xs text-muted">
                        {formatDateTime(n.deliveredAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Popover.Dialog>
      </PopoverContent>
    </Popover>
  );
};
