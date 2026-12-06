import { useEffect, useState } from "react";
import { useUpdateOrderStatus } from "../mutations";
import { getApiErrorMessage, getApiFieldErrors } from "../../../lib/api-error";
import { Button, Checkbox, ModalDialog } from "@heroui/react";
import { DialogModal } from "../../../components/ui/DialogModal";
import { PAYMENT_TYPE_LABELS, type Order } from "../types";
import { formatMoney } from "../../../lib/format";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { Check } from "lucide-react";

interface DeliveryOrderDialogProps {
  order: Order;
  onClose: () => void;
}

export const DeliveryOrderDialog = ({
  order,
  onClose,
}: DeliveryOrderDialogProps) => {
  const move = useUpdateOrderStatus();
  // phase = fase del diálogo: confirm (confirmación + casilla de cobro),
  // warning (se entregó pero el cobro no se registró: no había caja),
  // error (el backend rechazó la entrega).
  const [phase, setPhase] = useState<"confirm" | "warning" | "error">(
    "confirm",
  );
  const [errorMessage, setErrorMessage] = useState("");
  // collect = cobrar el saldo en efectivo al entregar (casilla del
  // diálogo). Por defecto sí; se reinicia si se abre otra entrega sin
  // desmontar el componente.
  const [collect, setCollect] = useState(true);
  useEffect(() => {
    setCollect(true);
    setPhase("confirm");
  }, [order.id]);

  // canCollect = ¿se puede cobrar el saldo en caja al entregar? Solo
  // EFECTIVO con saldo pendiente: en CRÉDITO el saldo queda en el plan y
  // en TRANSFERENCIA queda pendiente (dinero del banco).
  const canCollect = order.paymentType === "EFECTIVO" && order.balanceCents > 0;
  // confirmDeliver = confirmarEntrega: pasa la orden a ENTREGADO. Al éxito
  // cierra (la mutación real muestra el toast "Pedido entregado" e
  // invalida las listas); si el cobro no se registró por falta de caja,
  // muestra el aviso. Al error muestra el mensaje del backend.

  const confirmDeliver = () => {
    move.mutate(
      {
        id: order.id,
        status: "ENTREGADO",
        collectBalance: canCollect ? collect : false,
      },
      {
        onSuccess: (updated) => {
          if (updated?.cashSessionMissing) {
            setPhase("warning");
          } else {
            onClose();
          }
        },
        onError: (error) => {
          setErrorMessage(
            Object.values(getApiFieldErrors(error))[0] ??
              getApiErrorMessage(error),
          );
          setPhase("error");
        },
      },
    );
  };

  if (phase === "warning") {
    return (
      <DialogModal
        isOpen
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        title="No había caja abierta"
        description={`${order.folio}: la entrega se registró, pero el cobro no.`}
        footer={
          <Button variant="primary" onPress={onClose}>
            Entendido
          </Button>
        }
      >
        <p className="text-sm text-muted">
          El pedido quedó ENTREGADO, pero el cobro de{" "}
          {formatMoney(order.balanceCents)} no se registró en caja. Ábrela y
          regístralo manualmente.
        </p>
      </DialogModal>
    );
  }

  if (phase === "error") {
    return (
      <DialogModal
        isOpen
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        title="No se pudo entregar la orden"
        description={`${order.folio}: ${errorMessage}`}
        footer={
          <Button variant="primary" onPress={onClose}>
            Entendido
          </Button>
        }
      >
        <p className="text-sm text-muted">
          La orden quedó en su estatus anterior; revisa el mensaje e inténtalo
          de nuevo.
        </p>
      </DialogModal>
    );
  }

  return (
    <ConfirmDialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="¿Entregar la orden?"
      description={
        <div className="flex flex-col gap-1 text-sm">
          <p>
            <strong>{order.folio}</strong> — {order.customer.name} (
            {PAYMENT_TYPE_LABELS[order.paymentType]})
          </p>
          <p>
            Total {formatMoney(order.totalCents)} • Anticipo{" "}
            {formatMoney(order.depositCents)} • Saldo{" "}
            {formatMoney(order.balanceCents)}
          </p>
          {canCollect && (
            <div className="mt-1">
              <Checkbox.Root isSelected={collect} onChange={setCollect}>
                <Checkbox.Content>
                  <Checkbox.Control>
                    <Checkbox.Indicator>
                      {({ isSelected }) =>
                        isSelected ? <Check size={14} /> : null
                      }
                    </Checkbox.Indicator>
                  </Checkbox.Control>
                  <span className="text-sm font-medium">
                    Cobrar el saldo de {formatMoney(order.balanceCents)} en
                    efectivo y registrarlo en caja
                  </span>
                </Checkbox.Content>
              </Checkbox.Root>
              <p className="mt-1 text-xs text-muted">
                Opcional: si no lo cobras ahora, el saldo queda pendiente y lo
                puedes registrar después en Caja.
              </p>
            </div>
          )}
          {order.balanceCents > 0 && order.paymentType === "CREDITO" && (
            <p>
              El saldo de {formatMoney(order.balanceCents)} queda en el plan de
              crédito.
            </p>
          )}
          {order.balanceCents > 0 && order.paymentType === "TRANSFERENCIA" && (
            <p>
              Queda un saldo de {formatMoney(order.balanceCents)} pendiente por
              transferencia.
            </p>
          )}
          {order.balanceCents === 0 && (
            <p>El pedido está pagado en su totalidad.</p>
          )}
        </div>
      }
      confirmLabel="Sí, entregar"
      tone="primary"
      isConfirming={move.isPending}
      onConfirm={confirmDeliver}
    />
  );
};
