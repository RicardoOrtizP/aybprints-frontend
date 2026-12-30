import { DialogModal } from "../../../components/ui/DialogModal";
import { formatMoney } from "../../../lib/format";
import { useOrderPayments } from "../queries";
import type { Order } from "../types";
import { CancelOrderForm } from "./CancelOrderForm";

interface CancelOrderDialogProps {
  order: Order; // orden para cancelar
  onClose: () => void; // al cerrar cierra sin cancelar
  onSuccess?: (order: Order) => void; // la orden ya cancelada (para cerrar el detalle)
}
export const CancelOrderDialog = ({
  order,
  onClose,
  onSuccess,
}: CancelOrderDialogProps) => {
  // El desgloce sale del historial: anticipo (en la orden) + abonos
  const history = useOrderPayments(order.id);
  const paymentsTotalCents = (history.data?.payments ?? []).reduce(
    (acc, p) => acc + p.amountCents,
    0,
  );

  const creditPaymentTotalCents = (history.data?.creditPayments ?? []).reduce(
    (acc, p) => acc + p.amountCents,
    0,
  );

  // lo pagado según el historial: anticipo (en la orden) + abonos
  const knownPaidCents =
    order.depositCents + paymentsTotalCents + creditPaymentTotalCents;
  // Lo pagado derivado del saldo: total - saldo. En órdenes de crédito
  // incluye las parcialidades ya pagadas (que no vienen en el
  // historial de abonos y también bajan el saldo en el backend), así
  // que el total pagado es el mayor de los dos: el sugerido y el tope
  // coinciden con el tope que impone el backend.
  const derivedPaidCents = Math.max(order.totalCents - order.balanceCents, 0);
  const totalPaidCents = Math.max(knownPaidCents, derivedPaidCents);
  // El resto del desglose: pagos de crédito (o abonos si el historial
  // no cargó y no se pudieron separar).
  const otherPaidCents = Math.max(totalPaidCents - knownPaidCents, 0);

  return (
    <DialogModal
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={`¿Cancelar la orden ${order.folio}?`}
      description={`${order.customer.name} • Total ${formatMoney(order.totalCents)} • Saldo ${formatMoney(order.balanceCents)}`}
    >
      {history.isLoading ? (
        <p className="py-4 text-center text-sm text-muted">
          Cargando historial de pagos…
        </p>
      ) : (
        <CancelOrderForm
          order={order}
          depositCents={order.depositCents}
          paymentsCents={paymentsTotalCents}
          creditPaymentsCents={creditPaymentTotalCents}
          otherPaidCents={otherPaidCents}
          totalPaidCents={totalPaidCents}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </DialogModal>
  );
};
