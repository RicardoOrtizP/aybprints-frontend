// useBankAccounts = usarCuentasBancarias: lista con filtro opcional de

import { useQuery } from "@tanstack/react-query";
import { bankAccountKeys } from "./keys";
import { getBankAccounts } from "./api";

// activas/inactivas (sin filtro = todas, para la página de administración).
export const useBankAccounts = (filters: { isActive?: boolean } = {}) => {
  return useQuery({
    queryKey: bankAccountKeys.list(filters),
    queryFn: () => getBankAccounts(filters),
  });
};

// useActiveBankAccounts = usarCuentasBancariasActivas: solo las activas,
// que son las que se ofrecen como cuenta destino (BankAccountSelect).
export const useActiveBankAccounts = () => useBankAccounts({ isActive: true });
