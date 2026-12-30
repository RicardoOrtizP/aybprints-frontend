import { useState } from "react";
import { bankAccountLabel, type BankAccount } from "./types";
import { useBankAccounts } from "./queries";
import { useUpdateBankAccount } from "./mutations";
import { getApiErrorMessage, showApiSuccess } from "../../lib/api-error";
import { PageTransition } from "../../components/PageTransition";
import { PageHeader } from "../../components/ui/PageHeader";
import { Button } from "@heroui/react";
import { Landmark, Pause, Play, Plus } from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState";
import { DialogModal } from "../../components/ui/DialogModal";
import { ResultDialog } from "../../components/ui/ResultDialog";
import { BankAccountRow } from "./components/BankAccountRow";
import { BankAccountForm } from "./components/BankAccountForm";

export const BankAccountsPage = () => {
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<BankAccount | null>(null);

  // toggleresult - resultado de activar o desactivar desde la lista
  // para el dialogo de confirmación
  const [toggleResult, setToggleResult] = useState<
    | { kind: "success"; label: string; isActive: boolean }
    | { kind: "error"; label: string; isActive: boolean; message: string }
    | null
  >(null);

  const { data: accounts, isLoading, isError } = useBankAccounts();
  const rows = accounts ?? [];
  const activeTotal = rows.filter((a) => a.isActive).length;
  const inactiveTotal = rows.length - activeTotal;

  const updateAccount = useUpdateBankAccount();
  // toggleActive = activarODesactivar: acción rápida de la lista (solo
  // isActive, sin abrir el formulario).
  const toggleActive = (account: BankAccount) => {
    const nextIsActive = !account.isActive;
    updateAccount.mutate(
      { id: account.id, input: { isActive: nextIsActive } },
      {
        onSuccess: () =>
          setToggleResult({
            kind: "success",
            label: bankAccountLabel(account),
            isActive: nextIsActive,
          }),
        onError: (error) =>
          setToggleResult({
            kind: "error",
            label: bankAccountLabel(account),
            isActive: nextIsActive,
            message: getApiErrorMessage(error),
          }),
      },
    );
  };
  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Cuentas bancarias"
          subtitle="Cuentas destino para transferencias y depósitos: solo titular y terminación, nunca el número completo."
          actions={
            <Button variant="primary" onPress={() => setCreateOpen(true)}>
              <Plus size={16} /> Nueva cuenta
            </Button>
          }
          kpis={[
            {
              label: "Cuentas",
              value: accounts ? String(rows.length) : "—",
              icon: Landmark,
              tone: "default",
            },
            {
              label: "Activas",
              value: String(activeTotal),
              icon: Play,
              tone: "green",
            },
            {
              label: "Inactivas",
              value: String(inactiveTotal),
              icon: Pause,
              tone: "default",
            },
          ]}
        />

        {isLoading && (
          <div
            className="flex animate-pulse flex-col gap-3"
            aria-label="Cargando cuentas bancarias"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-16 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              ></div>
            ))}
          </div>
        )}
        {isError && (
          <p className="text-red-600 dark:text-red-400">
            No se pudieron cargar las cuentas bancarias.
          </p>
        )}
        {!isLoading && !isError && rows.length === 0 && (
          <EmptyState
            icon={Landmark}
            title="No hay cuentas bancarias"
            description={`Crea la primera cuenta con el botón "Nueva cuenta" para poder registrar transferencias y depósitos.`}
          />
        )}
        {!isLoading && !isError && rows.length > 0 && (
          <div className="flex flex-col gap-2">
            {rows.map((account) => (
              <BankAccountRow
                key={account.id}
                account={account}
                isToggling={
                  updateAccount.isPending &&
                  updateAccount.variables?.id === account.id
                }
                onEdit={() => setEditing(account)}
                onToggleActive={() => toggleActive(account)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal de alta: el mismo BankAccountForm que la edición */}
      <DialogModal
        isDismissable={false}
        isOpen={createOpen}
        onOpenChange={(open) => {
          if (!open) setCreateOpen(false);
        }}
        title="Nueva cuenta bancaria"
        description="Registra el titular y la terminación de la cuenta. Nunca el número completo."
      >
        <BankAccountForm
          onSuccess={(account) => {
            setCreateOpen(false);
            showApiSuccess(
              `Cuenta creada`,
              `${bankAccountLabel(account)} ya se puede usar como cuenta destino.`,
            );
          }}
          onClose={() => setCreateOpen(false)}
        />
      </DialogModal>

      {/* Modal de edición: precarga la cuenta elegida */}
      {editing && (
        <DialogModal
          isDismissable={false}
          isOpen
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          title={`Editar ${bankAccountLabel(editing)}`}
          description="Cmabiar el titular o la terminación no afecta el historial ya registrado."
        >
          <BankAccountForm
            account={editing}
            onSuccess={(account) => {
              setEditing(null);
              showApiSuccess(
                "Cuenta actualizada",
                `${bankAccountLabel(account)} quedó guardada.`,
              );
            }}
            onClose={() => setEditing(null)}
          />
        </DialogModal>
      )}

      {/* Confirmación de activar / desactivar desde la lista. */}
      {toggleResult && (
        <ResultDialog
          isOpen
          onOpenChange={(open) => {
            if (!open) setToggleResult(null);
          }}
          kind={toggleResult.kind}
          title={
            toggleResult.kind === "success"
              ? toggleResult.isActive
                ? "¡Cuenta activada!"
                : "¡Cuenta desactivada!"
              : toggleResult.isActive
                ? "No se pudo activar la cuenta"
                : "No se pudo desactivar la cuenta"
          }
          description={
            toggleResult.kind === "success"
              ? toggleResult.isActive
                ? `"${toggleResult.label}" volvió a ofrecerse como cuenta destino.`
                : `"${toggleResult.label}" ya no se ofrece como cuenta destino. El historial que la usó conserva su etiqueta.`
              : toggleResult.message
          }
          onConfirm={() => setToggleResult(null)}
        />
      )}
    </PageTransition>
  );
};
