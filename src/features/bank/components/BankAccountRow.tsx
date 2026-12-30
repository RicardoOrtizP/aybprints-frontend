// BankAccountRow = fila de una cuenta en la lista: titular, terminación

import { Pause, Pencil, Play } from "lucide-react";
import { bankAccountLabel, type BankAccount } from "../types";
import { Button, Chip } from "@heroui/react";

// ····XXXX, estado y acciones (editar, activar/desactivar).
export const BankAccountRow = ({
  account,
  isToggling,
  onEdit,
  onToggleActive,
}: {
  account: BankAccount;
  isToggling: boolean;
  onEdit: () => void;
  onToggleActive: () => void;
}) => (
  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
    <div className="min-w-44 flex-1">
      <p className="font-semibold text-zinc-900 dark:text-slate-200">
        {account.holderName}
      </p>
      <p className="text-sm text-muted">
        Terminación ····{account.accountEnding}
      </p>
      {!account.isActive && (
        <p className="text-xs text-muted">
          Inactiva: no se ofrece como cuenta destino en abonos, devoluciones ni
          pagos de crédito.
        </p>
      )}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <Chip color={account.isActive ? "success" : "default"}>
        {account.isActive ? "Activa" : "Inactiva"}
      </Chip>
      <Button
        type="button"
        variant="secondary"
        onPress={onEdit}
        aria-label={`Editar ${bankAccountLabel(account)}`}
      >
        <Pencil size={16} /> Editar
      </Button>
      <Button
        type="button"
        variant="ghost"
        onPress={onToggleActive}
        isPending={isToggling}
        aria-label={
          account.isActive
            ? `Desactivar ${bankAccountLabel(account)}`
            : `Activar ${bankAccountLabel(account)}`
        }
      >
        {account.isActive ? (
          <>
            <Pause size={16} /> Desactivar
          </>
        ) : (
          <>
            <Play size={16} /> Activar
          </>
        )}
      </Button>
    </div>
  </div>
);
