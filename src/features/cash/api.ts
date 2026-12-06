import axios from "axios";
import { apiClient } from "../../lib/apli-client";
import { unwrapPage, type Page } from "../../lib/format";
import type {
  CashMovementInput,
  CashSession,
  CloseCashInput,
  OpenCashInput,
} from "./types";

// getCurrentCashSession - obtenerSesionActualDeCaja , sesion abierta el día, o null si no hay
export const getCurrentCashSession = async (): Promise<CashSession | null> => {
  try {
    const { data } = await apiClient.get<CashSession | null>("/cash/current");
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null;
    }
    throw error;
  }
};

// openCashSession - abrirSesionDeCaja, abre la caja con el monto inicial
export const openCashSession = async (
  input: OpenCashInput,
): Promise<CashSession> => {
  const { data } = await apiClient.post<CashSession>("/cash/open", input);
  return data;
};

// addCashMovement - agregarMovimientoDeCaja, registra un ingreso o gasto en la sesion abierta.
export const addCashMovement = async (
  input: CashMovementInput,
): Promise<CashSession> => {
  const { data } = await apiClient.post<CashSession>("/cash/movements", input);
  return data;
};

// closeCashSession - cerrarSesionDeCaja
export const closeCashSession = async (
  input: CloseCashInput,
): Promise<CashSession> => {
  const { data } = await apiClient.post<CashSession>("/cash/close", input);
  return data;
};

// getCashSessions - obtenerSesionesDeCaja, sesiones cerradas, con filtros de fecha y tipo de cierre
export const getCashSessions = async (
  from?: string,
  to?: string,
  closingType?: string,
  page?: number,
  limit?: number,
): Promise<Page<CashSession>> => {
  const { data } = await apiClient.get<Page<CashSession> | CashSession[]>(
    "/cash/sessions",
    {
      params: {
        from: from || undefined,
        to: to || undefined,
        closingType: closingType || undefined,
        page: page || undefined,
        limit: limit || undefined,
      },
    },
  );
  return unwrapPage<CashSession>(data);
};

export const getCashSessionById = async (id: string): Promise<CashSession> => {
  const { data } = await apiClient.get<CashSession>(`/cash/sessions/${id}`);
  return data;
};
