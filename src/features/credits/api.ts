import { apiClient } from "../../lib/api-client";
import { unwrapPage, type Page } from "../../lib/format";
import {
  type Credit,
  type CreditByCustomer,
  type CreditCorte,
  type CreditPayment,
  type CreditPaymentInput,
  type CreditsFilters,
  type PaginatedCredits,
} from "./types";

// RawCredit = crédito tal como lo devuelve el backend (PublicCredit):
// trae `orderFolio` (no `folio`), el saldo como `remainingCents` y el
// estatus ya derivado, con `isOverdue` y `daysOverdue`.
interface RawCredit {
  id: string;
  orderId: string;
  orderFolio: string | null;
  customerId: string;
  customerName: string | null;
  customerPhone: string | null;
  totalCents: number;
  paidCents: number;
  remainingCents: number;
  status: "AL_CORRIENTE" | "VENCIDO" | "SALDADO";
  isOverdue: boolean;
  daysOverdue: number;
  weeks: number;
  dueDate: string;
  payments?: CreditPayment[];
  cashSessionMissing?: boolean;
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

// RawCredit = crédito tal como lo devuelve el backend: igual que
// Credit, sin los alias de la página anterior.
interface RawCredit extends Omit<Credit, "folio" | "overdue"> {
  cashSessionMissing?: boolean;
}

// mapCredit = mapearCrédito: deja el crédito del backend tal cual y
// solo agrega los alias que usa la página anterior.
const mapCredit = (c: RawCredit): Credit => ({
  ...c,
  folio: c.orderFolio,
  overdue: c.isOverdue,
  pendingCents: c.remainingCents,
  nextDueDate: c.status === "SALDADO" ? null : c.dueDate,
});
// getCredits = obtenerCreditos: créditos INDIVIDUALES (uno por pedido),
// paginados por CRÉDITO. El backend agrupa por cliente, así que aquí se
// aplana: cada grupo aporta sus créditos.

/*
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

// getCreditsByCustomer = obtenerCreditosPorCliente: créditos AGRUPADOS
// por cliente, paginados por CLIENTE: cada grupo trae TODOS sus
// créditos y sus totales reales.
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
*/

// getCreditById = obtenerCreditoPorId: un crédito con su saldo y su
// historial de abonos embebido (payments).
export const getCreditById = async (
  id: string,
): Promise<Credit & { payments: CreditPayment[] }> => {
  const { data } = await apiClient.get<RawCredit>(`/credits/${id}`);
  return { ...mapCredit(data), payments: data.payments ?? [] };
};

// RegisterCreditPaymentResult = resultadoDeRegistrarAbono: el crédito
// actualizado tras el abono, con su historial y el aviso de caja.
export interface RegisterCreditPaymentResult extends Credit {
  payments: CreditPayment[];
  // cashSessionMissing = falta caja: el abono quedó registrado pero no
  // entró a caja porque no hay sesión abierta (solo viene si aplica).
  cashSessionMissing?: boolean;
}

// registerCreditPayment = registrarAbonoAlCredito: abono libre,
// cualquier monto > 0 con tope en el saldo. En transferencia/depósito
// el input lleva bankAccountId (cuenta destino activa); en efectivo no.
export const registerCreditPayment = async (
  id: string,
  input: CreditPaymentInput,
): Promise<RegisterCreditPaymentResult> => {
  const { data } = await apiClient.post<RawCredit>(
    `/credits/${id}/payments`,
    input,
  );
  return {
    ...mapCredit(data),
    payments: data.payments ?? [],
    cashSessionMissing: data.cashSessionMissing,
  };
};

// getCreditCorte = obtenerCorteDeCreditos: el resumen y los clientes
// con saldo para la vista del corte.
export const getCreditCorte = async (): Promise<CreditCorte> => {
  const { data } = await apiClient.get<CreditCorte>("/credits/corte");
  return data;
};

export const buildCreditsParams = (filters: CreditsFilters = {}) => ({
  ...(filters.status ? { status: filters.status } : {}),
  ...(filters.search ? { search: filters.search } : {}),
  page: filters.page ?? 1,
  limit: filters.limit ?? 10,
  sortBy: filters.sortBy ?? "createdAt",
  sortOrder: filters.sortOrder ?? "DESC",
  ...(filters.from ? { from: filters.from } : {}),
  ...(filters.to ? { to: filters.to } : {}),
});

// mapCredit = mapearCredito: alias que usa la página (folio,
// overdue) desde los nombres reales de la API (orderFolio,
// isOverdue).
// const mapCredit = (credit: Credit): Credit => ({
//   ...credit,
//   folio: credit.orderFolio,
//   overdue: credit.isOverdue,
// });

// getCredits = listarCreditos: vista individual. El backend pagina
// créditos pero los devuelve agrupados por cliente; aquí se
// aplanan a créditos sueltos. El total sigue siendo de créditos.
export const getCredits = async (
  filters: CreditsFilters = {},
): Promise<PaginatedCredits<Credit>> => {
  const { data } = await apiClient.get<PaginatedCredits<CreditByCustomer>>(
    "/credits",
    { params: buildCreditsParams(filters) },
  );
  return {
    ...data,
    data: data.data.flatMap((group) => group.credits.map(mapCredit)),
  };
};

// getCreditsByCustomer = listarCreditosPorCliente: vista agrupada;
// el total es de clientes. Solo se mapean los alias internos.
export const getCreditsByCustomer = async (
  filters: CreditsFilters = {},
): Promise<PaginatedCredits<CreditByCustomer>> => {
  const { data } = await apiClient.get<PaginatedCredits<CreditByCustomer>>(
    "/credits/by-customer",
    { params: buildCreditsParams(filters) },
  );
  return {
    ...data,
    data: data.data.map((group) => ({
      ...group,
      credits: group.credits.map(mapCredit),
    })),
  };
};
