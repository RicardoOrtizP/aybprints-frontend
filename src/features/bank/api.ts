// getBankAccounts = listarCuentasBancarias: todas, o solo activas / solo

import { apiClient } from "../../lib/api-client";
import type {
  BankAccount,
  CreateBankAccountInput,
  UpdateBankAccountInput,
} from "./types";

// inactivas con el filtro isActive (sin filtro = todas).
export const getBankAccounts = async (
  filters: { isActive?: boolean } = {},
): Promise<BankAccount[]> => {
  const { data } = await apiClient.get<BankAccount[]>("/bank-accounts", {
    params: {
      ...(filters.isActive !== undefined ? { isActive: filters.isActive } : {}),
    },
  });
  return data;
};

// createBankAccount = crearCuentaBancaria: alta con titular + terminación.
export const createBankAccount = async (
  input: CreateBankAccountInput,
): Promise<BankAccount> => {
  const { data } = await apiClient.post<BankAccount>("/bank-accounts", input);
  return data;
};

// updateBankAccount = actualizarCuentaBancaria: edición parcial; también
// sirve para activar/desactivar (solo { isActive }).
export const updateBankAccount = async (
  id: string,
  input: UpdateBankAccountInput,
): Promise<BankAccount> => {
  const { data } = await apiClient.patch<BankAccount>(
    `/bank-accounts/${id}`,
    input,
  );
  return data;
};
