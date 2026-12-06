import { Button, Chip } from "@heroui/react";
import { DialogModal } from "../../../components/ui/DialogModal";
import { formatDate, formatMoney } from "../../../lib/format";
import { MessageCircle, Phone } from "lucide-react";
import { getApiErrorMessage } from "../../../lib/api-error";
import { useCustomerById, useCustomers } from "../queries";
const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDIENTE: "Pendiente",
  EN_DISENO: "En diseño",
  CORTE_IMPRESION: "Corte / Impresión",
  ARMADO: "Armado",
  LISTO_PARA_ENTREGA: "Listo para entrega",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};

const ORDER_STATUS_CHIP_COLORS: Record<
  string,
  "accent" | "danger" | "default" | "success" | "warning"
> = {
  PENDIENTE: "warning",
  EN_DISENO: "default",
  CORTE_IMPRESION: "default",
  ARMADO: "default",
  LISTO_PARA_ENTREGA: "accent",
  ENTREGADO: "success",
  CANCELADO: "danger",
};

const phoneForWhatsApp = (phoneNormalized: string | null): string | null =>
  phoneNormalized ? `52${phoneNormalized}` : null;

interface CustomerInfoProps {
  id: string | null;
  onClose: () => void;
}
export const CustomerInfo = ({ id, onClose }: CustomerInfoProps) => {
  const customerQuery = useCustomerById(id!);
  const customer = customerQuery.data ?? null;
  const lastOrder = customer?.lastOrder ?? null;

  return (
    <DialogModal
      isOpen
      title="Detalles de cliente"
      description=""
      isDismissable
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="md"
      footer={
        <Button variant="secondary" onPress={onClose}>
          Cerrar
        </Button>
      }
    >
      {customerQuery.isLoading && (
        <p className="text-sm text-muted">Cargando información del cliente…</p>
      )}
      {customerQuery.isError && (
        <p className="text-sm text-danger">
          {getApiErrorMessage(customerQuery.error)}
        </p>
      )}
      {customer && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <p className="flex items-center gap-2 text-sm">
              <Phone size={15} className="text-muted" />
              {customer.phone ?? "Sin teléfono registrado"}
            </p>
            <div>
              <Button
                variant="secondary"
                size="sm"
                onPress={() =>
                  window.open(`https://wa.me/+52${customer.phone}`, "_blank")
                }
              >
                <MessageCircle size={15} />
                Escribir por WhatsApp
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
            <p className="text-xs text-muted">Pedidos creados</p>
            <p className="text-2xl font-bold">{customer.ordersCount ?? 0}</p>
          </div>

          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold">Último pedido</p>
            {lastOrder ? (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <span className="text-sm font-semibold">{lastOrder.folio}</span>
                <Chip
                  color={
                    ORDER_STATUS_CHIP_COLORS[lastOrder.status] ?? "default"
                  }
                  size="sm"
                >
                  {ORDER_STATUS_LABELS[lastOrder.status] ?? lastOrder.status}
                </Chip>
                <span className="ml-auto text-sm font-bold">
                  {formatMoney(lastOrder.totalCents)}
                </span>
                <span className="w-full text-xs text-muted">
                  {formatDate(lastOrder.createdAt)}
                </span>
              </div>
            ) : (
              <p className="text-sm text-muted">
                Este cliente todavía no tiene pedidos.
              </p>
            )}
          </div>
        </div>
      )}
    </DialogModal>
  );
};
