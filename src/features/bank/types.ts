export interface BankAccount {
  id: string;
  holderName: string;
  accountEnding: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Datos para crear una cuenta (Post /bank-accounts)
export interface CreateBankAccountInput {
  holderName: string;
  accountEnding: string;
}

export interface UpdateBankAccountInput {
  holderName?: string;
  accountEnding?: string;
  isActive?: boolean;
}

export const bankAccountLabel = (
  account: Pick<BankAccount, "holderName" | "accountEnding">,
): string => `${account.holderName} ····${account.accountEnding}`;
