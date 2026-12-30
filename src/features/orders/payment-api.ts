// registerOrderPayment = registrarAbono: abona a la orden y devuelve la

import { apiClient } from "../../lib/api-client";
import type {
  CancelOrderRefundInput,
  CancelOrderResult,
  OrderPaymentsHistory,
  RegisterOrderPaymentInput,
  RegisterOrderPaymentResult,
} from "./payment-types";

// orden con el saldo ya actualizado.
export const registerOrderPayment = async (
  orderId: string,
  input: RegisterOrderPaymentInput,
): Promise<RegisterOrderPaymentResult> => {
  const { data } = await apiClient.post<RegisterOrderPaymentResult>(
    `/orders/${orderId}/payments`,
    input,
  );
  return data;
};

// getOrderPayments = obtenerHistorialDePagos: abonos y devoluciones de
// la orden, recientes primero.
export const getOrderPayments = async (
  orderId: string,
): Promise<OrderPaymentsHistory> => {
  const { data } = await apiClient.get<OrderPaymentsHistory>(
    `/orders/${orderId}/payments`,
  );
  return data;
};

// cancelOrder = cancelarOrden: cancela la orden; con `refund` devuelve
// dinero (tope: lo pagado), sin `refund` cancela sin devolución.
export const cancelOrder = async (
  orderId: string,
  refund?: CancelOrderRefundInput,
): Promise<CancelOrderResult> => {
  const { data } = await apiClient.post<CancelOrderResult>(
    `/orders/${orderId}/cancel`,
    {
      ...(refund ? { refund } : {}),
    },
  );
  return data;
};
