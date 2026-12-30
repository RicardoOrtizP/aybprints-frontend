import { motion } from "framer-motion";
import { KanbanColumn } from "../components/KanbanColumn";
import { KANBAN_STATUSES, type OrderStatus } from "../../orders/types";
import { useEffect, useMemo, useState } from "react";
import { handleKanbanDrop } from "../../orders/lib/kanban";
import { monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";

import { useUpdateOrderStatus } from "../../orders/mutations";
import { useOrders } from "../../orders/queries";
import { useOrderUiStore } from "../../orders/store";
import { PageHeader } from "../../../components/ui/PageHeader";
import { Button, Input, TextField } from "@heroui/react";
import { KanbanSquare } from "lucide-react";
import { PageTransition } from "../../../components/PageTransition";
import { OrderReceiptDialog } from "../../orders/components/OrderReceiptDialog";
import { EditOrderModal } from "../../orders/components/EditOrderModal";
import { DeliveryOrderDialog } from "../../orders/components/DeliverOrderDialog";
import { OrderDetailDialog } from "../../orders/components/OrderDetailDialog";
import { RegisterPaymentDialog } from "../../orders/components/RegisterPaymentDialog";

export function KanbanPage() {
  const openNewOrder = useOrderUiStore((s) => s.openNewOrder);

  const orderSelected = useOrderUiStore((s) => s.orderSelected);
  const orderAction = useOrderUiStore((s) => s.orderAction);
  const setOrderAction = useOrderUiStore((s) => s.setOrderAction);
  const setOrderSelected = useOrderUiStore((s) => s.setOrderSelected);

  const [search, setSearch] = useState("");
  const [draggingStatus, setDraggingStatus] = useState<OrderStatus | null>(
    null,
  );
  // El Kanban muestra solo órdenes activas (sin ENTREGADO ni CANCELADO).
  const { data, isLoading, isError } = useOrders({ limit: 100 });
  const move = useUpdateOrderStatus();

  // Monitor global: sabe qué estatus se está arrastrando (para atenuar
  // las columnas que no son destino válido). El drop lo maneja cada
  // columna con su propio dropTargetForElements.
  useEffect(
    () =>
      monitorForElements({
        onDragStart: ({ source }) =>
          setDraggingStatus(source.data.status as OrderStatus),
        onDrop: () => setDraggingStatus(null),
      }),
    [],
  );

  const orders = useMemo(() => {
    const all = data?.data ?? [];
    const active = all.filter((o) => KANBAN_STATUSES.includes(o.status));
    if (!search.trim()) return active;
    const q = search.trim().toLowerCase();
    return active.filter(
      (o) =>
        o.folio.toLowerCase().includes(q) ||
        o.customer?.name.toLowerCase().includes(q) ||
        o.customer?.phone.includes(q),
    );
  }, [data, search]);

  const handleDropOrder = (orderId: string, targetStatus: OrderStatus) => {
    const order = orders.find((o) => o.id === orderId);
    handleKanbanDrop({
      order,
      targetStatus,
      move: (args) => move.mutate(args),
    });
  };

  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Tablero"
          subtitle="Arrastra las tarjetas entre columnas o usa el botón Mover. Solo se muestran órdenes activas (sin entregadas ni canceladas)."
          actions={
            <Button variant="primary" onPress={openNewOrder}>
              Nueva orden
            </Button>
          }
          kpis={[
            {
              label: "Órdenes activas",
              value: data ? String(orders.length) : "—",
              icon: KanbanSquare,
              tone: "cyan",
            },
          ]}
        />
        <TextField aria-label="Buscar en el tablero" className="max-w-md">
          <Input
            placeholder="Buscar por folio, cliente o teléfono..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </TextField>

        {isLoading && (
          <p className="py-12 text-center text-sm text-muted">
            Cargando tablero...
          </p>
        )}
        {isError && (
          <p className="text-sm text-red-600">No se pudo cargar el tablero.</p>
        )}

        {!isLoading && !isError && (
          <div className="overflow-x-auto pb-2">
            <div className="flex gap-3 min-w-max">
              {KANBAN_STATUSES.map((status) => (
                <KanbanColumn
                  key={status}
                  status={status}
                  orders={orders.filter((o) => o.status === status)}
                  draggingStatus={draggingStatus}
                  //   moving={move.isPending}
                  onMove={(order, nextStatus) =>
                    move.mutate({ id: order.id, status: nextStatus })
                  }
                  onDropOrder={handleDropOrder}
                />
              ))}
            </div>
          </div>
        )}
      </div>
      {orderSelected && orderAction === "VIEW" && (
        <OrderDetailDialog
          order={orderSelected}
          onClose={() => {
            setOrderAction("");
            setOrderSelected(null);
          }}
        />
      )}
      {orderSelected && orderAction === "EDIT" && (
        <EditOrderModal
          orderId={orderSelected.id}
          onClose={() => {
            setOrderAction("");
            setOrderSelected(null);
          }}
        />
      )}
      {orderSelected && orderAction === "DELIVERY" && (
        <DeliveryOrderDialog
          order={orderSelected}
          onClose={() => {
            setOrderAction("");
            setOrderSelected(null);
          }}
        />
      )}
      {orderSelected && orderAction === "RECEIPT" && (
        <OrderReceiptDialog
          order={orderSelected}
          onClose={() => {
            setOrderAction("");
            setOrderSelected(null);
          }}
        />
      )}
      {orderSelected && orderAction === "PAY" && (
        <RegisterPaymentDialog
          order={orderSelected}
          onClose={() => {
            setOrderAction("");
            setOrderSelected(null);
          }}
        />
      )}
    </PageTransition>
  );
}
