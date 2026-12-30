import { Description, FieldError, Label, ListBox, Select } from "@heroui/react";
import { useActiveBankAccounts } from "../queries";
import { bankAccountLabel } from "../types";

export interface BankAccountSelectProps {
  // value = id de la cuenta elegida, o null si aún no se elige.
  value: string | null;
  // onChange = alCambiar: recibe el id elegido (o null si se limpia).
  onChange: (bankAccountId: string | null) => void;
  // label = etiqueta del campo. Por defecto "Cuenta destino".
  label?: string;
  // isRequired = muestra el * y marca el campo como obligatorio (la
  // regla de verdad vive en el esquema zod del formulario padre).
  isRequired?: boolean;
  isDisabled?: boolean;
  // errorMessage = error de validación del formulario padre, si lo hay.
  errorMessage?: string;
  // name = nombre del campo (para el formulario HTML). Por defecto
  // "bankAccountId", igual que en el contrato del backend.
  name?: string;
}

// labelClassName = mismo estilo de etiqueta que FormField/FormSelect.

export function BankAccountSelect({
  value,
  onChange,
  label = "Cuenta destino",
  isRequired,
  isDisabled,
  errorMessage,
  name = "bankAccountId",
}: BankAccountSelectProps) {
  const { data: accounts, isLoading, isError } = useActiveBankAccounts();
  const activeAccounts = accounts ?? [];

  // Sin cuentas activas (y ya cargó): aviso en vez de select vacío.
  if (!isLoading && !isError && activeAccounts.length === 0) {
    return (
      <div className="flex flex-col gap-1.5">
        <Label className="text-muted">{label}</Label>
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          No hay cuentas bancarias activas. Crea una en{" "}
          <strong>Cuentas bancarias</strong> para poder registrar transferencias
          o depósitos.
        </p>
        {errorMessage && <FieldError>{errorMessage}</FieldError>}
      </div>
    );
  }

  return (
    <Select.Root
      name={name}
      selectedKey={value}
      onSelectionChange={(key) => onChange((key as string | null) ?? null)}
      isInvalid={!!errorMessage}
      isDisabled={isDisabled || isLoading}
      isRequired={isRequired}
      placeholder={isLoading ? "Cargando cuentas…" : "Selecciona una cuenta"}
      fullWidth
      className="flex flex-col gap-1.5"
    >
      <Label className="text-muted">{label}</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {activeAccounts.map((account) => (
            <ListBox.Item
              key={account.id}
              id={account.id}
              textValue={bankAccountLabel(account)}
            >
              {bankAccountLabel(account)}
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
      {isError && !errorMessage && (
        <Description>
          No se pudieron cargar las cuentas. Inténtalo de nuevo.
        </Description>
      )}
      {errorMessage && <FieldError>{errorMessage}</FieldError>}
    </Select.Root>
  );
}
