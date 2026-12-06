import { apiClient } from "../../lib/apli-client";
import { unwrapPage, type Page } from "../../lib/format";
import {
  isCreditOverdue,
  type Credit,
  type CreditByCustomer,
  type CreditPayment,
  type CreditPaymentInput,
  type Installment,
} from "./types";

// // getCredits = obtenerCreditos: lista de creditos con filtros de estatus y busqueda.
// export const getCredits = async (
//   status?: string,
//   search?: string,
// ): Promise<Credit[]> => {
//   const { data } = await apiClient.get<Credit[] | Page<Credit>>("/credits", {
//     params: { status: status || undefined, search: search || undefined },
//   });
//   return Array.isArray(data) ? data : unwrapPage<Credit>(data).data;
// };

// getCreditById = obtenerCreditoPorId: un credito con sus totales (total, saldado, pendiente).
export const getCreditById = async (id: string): Promise<Credit> => {
  const { data } = await apiClient.get<Credit>(`/credits/${id}`);
  return data;
};

// getCreditInstallments = obtenerPagosSemanales: plan semanal del credito (numero, vencimiento, monto, estado).
export const getCreditInstallments = async (
  id: string,
): Promise<Installment[]> => {
  const { data } = await apiClient.get<Installment[]>(
    `/credits/${id}/installments`,
  );
  return data;
};

// registerCreditPayment = registrarAbonoAlCredito: registra un abono (efectivo, transferencia o deposito).
export const registerCreditPayment = async (
  id: string,
  input: CreditPaymentInput,
): Promise<CreditPayment> => {
  const { data } = await apiClient.post<CreditPayment>(
    `/credits/${id}/payments`,
    input,
  );
  return data;
};

// RawCredit = crédito tal como lo devuelve el backend (PublicCredit):
// trae `orderFolio` (no `folio`) y no trae `overdue` (se calcula aquí).
interface RawCredit {
  id: string;
  orderId: string;
  orderFolio: string | null;
  customerId: string;
  customerName: string | null;
  customerPhone: string | null;
  totalCents: number;
  paidCents: number;
  pendingCents: number;
  status: string;
  weeks: number;
  weeklyAmountCents: number;
  nextDueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

// RawCreditByCustomer = grupo tal como lo devuelve el backend
// (PublicCreditByCustomer): cliente con sus totales y sus créditos.
interface RawCreditByCustomer {
  customerId: string;
  customerName: string | null;
  customerPhone: string | null;
  totalCreditCents: number;
  paidCents: number;
  pendingCents: number;
  credits: RawCredit[];
}

// mapCredit = mapearCrédito: del crédito del backend al `Credit` del
// frontend (folio + overdue calculado desde el próximo cobro).
const mapCredit = (c: RawCredit): Credit => ({
  id: c.id,
  customerId: c.customerId,
  customerName: c.customerName ?? "",
  customerPhone: c.customerPhone ?? "",
  weeks: c.weeks,
  orderId: c.orderId,
  folio: c.orderFolio,
  totalCents: c.totalCents,
  paidCents: c.paidCents,
  pendingCents: c.pendingCents,
  nextDueDate: c.nextDueDate,
  overdue: isCreditOverdue(c),
  createdAt: c.createdAt,
});

// getCredits = obtenerCreditos: créditos INDIVIDUALES (uno por pedido),
// paginados por CRÉDITO. El backend agrupa por cliente, así que aquí se
// aplana: cada grupo aporta sus créditos. El `total` del sobre es la
// cantidad de CRÉDITOS (por eso este listado sí pagina bien por crédito:
// cada crédito es una fila, no se parte ningún grupo).
export const getCredits = async (
  status?: string,
  search?: string,
  page = 1,
  limit = 20,
): Promise<Page<Credit>> => {
  const { data } = await apiClient.get<Page<RawCreditByCustomer>>("/credits", {
    params: {
      status: status || undefined,
      search: search || undefined,
      page,
      limit,
    },
  });
  const envelope = unwrapPage<RawCreditByCustomer>(data);
  return {
    ...envelope,
    data: envelope.data.flatMap((g) => g.credits.map(mapCredit)),
  };
};

// getCreditsByCustomer = obtenerCreditosPorCliente: créditos AGRUPADOS por
// cliente, paginados por CLIENTE: cada grupo trae TODOS sus créditos y sus
// totales reales (un cliente con 25 créditos sale completo en una sola
// página). El `total` del sobre es la cantidad de CLIENTES.
export const getCreditsByCustomer = async (
  status?: string,
  search?: string,
  page = 1,
  limit = 20,
): Promise<Page<CreditByCustomer>> => {
  const { data } = await apiClient.get<Page<RawCreditByCustomer>>(
    "/credits/by-customer",
    {
      params: {
        status: status || undefined,
        search: search || undefined,
        page,
        limit,
      },
    },
  );
  const envelope = unwrapPage<RawCreditByCustomer>(data);
  return {
    ...envelope,
    data: envelope.data.map((g) => ({
      ...g,
      credits: g.credits.map(mapCredit),
    })),
  };
};
