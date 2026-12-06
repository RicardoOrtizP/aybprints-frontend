import {
  Checkbox,
  Description,
  FieldError,
  Input,
  Label,
  NumberField,
  TextField,
  Select,
  ListBox,
  NumberFieldDecrementButton,
  NumberFieldIncrementButton,
  TextArea,
} from "@heroui/react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Files,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
  type RegisterOptions,
} from "react-hook-form";

// baseProps = lo común a los tres componentes
type BaseFieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
  description?: string;
  isDisabled?: boolean;
  isRequired?: boolean;
};

// labelClassName = estilo de etiqueta compartido por los tres campos
const labelClassName = "text-muted";

export type FormFieldType =
  | "text"
  | "email"
  | "password"
  | "number"
  | "tel"
  | "url"
  | "search"
  | "textarea";

export type FormFieldProps<T extends FieldValues> = BaseFieldProps<T> & {
  type?: FormFieldType;
  placeholder?: string;
  autoComplete?: string;
  min?: number;
  max?: number;
  step?: number;
  decimals?: number;
  className?: string;
  rows?: number;
  onBlur?: (value: unknown) => void;
};

export function FormField<T extends FieldValues>({
  control,
  name,
  label,
  type = "text",
  placeholder,
  autoComplete,
  description,
  isDisabled,
  isRequired,
  min,
  max,
  step,
  decimals,
  className,
  rows,
  onBlur,
}: FormFieldProps<T>) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const labelNode = <Label className={labelClassName}>{label}</Label>;

        if (type === "number") {
          return (
            <NumberField.Root
              name={name}
              value={field.value ?? undefined}
              onChange={(value) =>
                field.onChange(Number.isNaN(value) ? undefined : value)
              }
              onBlur={field.onBlur}
              isInvalid={!!fieldState.error}
              isDisabled={isDisabled}
              isRequired={isRequired}
              minValue={min}
              maxValue={max}
              step={step}
              formatOptions={
                decimals !== undefined
                  ? {
                      minimumFractionDigits: decimals,
                      maximumFractionDigits: decimals,
                      useGrouping: false,
                    }
                  : { useGrouping: false }
              }
              fullWidth
              className={`flex flex-col gap-1.5`}
            >
              {labelNode}
              <NumberField.Group className={className}>
                <NumberFieldDecrementButton />
                <NumberField.Input
                  placeholder={placeholder}
                  className={className}
                />
                <NumberFieldIncrementButton />
              </NumberField.Group>
              {description && !fieldState.error && (
                <Description>{description}</Description>
              )}
              <FieldError>{fieldState.error?.message}</FieldError>
            </NumberField.Root>
          );
        }

        if (type === "textarea") {
          return (
            <TextField
              name={name}
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={() => {
                field.onBlur();
                onBlur?.(field.value);
              }}
              isInvalid={!!fieldState.error}
              isDisabled={isDisabled}
              isRequired={isRequired}
              fullWidth
              className="flex flex-col gap-1.5"
            >
              {labelNode}
              <TextArea
                ref={field.ref}
                rows={rows ?? 2}
                {...(placeholder ? { placeholder } : {})}
                className={`w-full ${className}`}
              />
              {description && !fieldState.error && (
                <Description>{description}</Description>
              )}
              <FieldError>{fieldState.error?.message}</FieldError>
            </TextField>
          );
        }
        return (
          <TextField
            name={name}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            isInvalid={!!fieldState.error}
            isDisabled={isDisabled}
            isRequired={isRequired}
            type={isPassword && !show ? "password" : isPassword ? "text" : type}
            {...(autoComplete ? { autoComplete } : {})}
            fullWidth
            className={`flex flex-col gap-1.5`}
          >
            {labelNode}
            <div className="relative">
              <Input
                ref={field.ref}
                {...(placeholder ? { placeholder } : {})}
                className={
                  isPassword
                    ? `w-full pr-10 ${className}`
                    : `w-full ${className}`
                }
              />
              {isPassword && (
                <button
                  type="button"
                  // onMouseDown + preventDefault = el ojo no le roba el
                  // foco al input (sin esto, el clic dispara el onBlur
                  // y valida el campo antes de tiempo).
                  onMouseDown={(e) => e.preventDefault()}
                  tabIndex={-1}
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-900 dark:text-zinc-200 hover:text-foregorund dark:hover:text-slate-300"
                  aria-label={
                    show ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              )}
            </div>
            {description && !fieldState.error && (
              <Description>{description}</Description>
            )}
            <FieldError>{fieldState.error?.message}</FieldError>
          </TextField>
        );
      }}
    />
  );
}

// FormField checkbox
export type FormCheckboxProps<T extends FieldValues> = BaseFieldProps<T> & {
  /** El texto de la casilla (puede llevar un enlace, por ejemplo). */
  label: ReactNode;
};

export function FormCheckbox<T extends FieldValues>({
  control,
  name,
  label,
  description,
  isDisabled,
  isRequired,
}: FormCheckboxProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="flex flex-col gap-1">
          <Checkbox.Root
            name={field.name}
            isSelected={!!field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            isInvalid={!!fieldState.error}
            isDisabled={isDisabled}
            isRequired={isRequired}
          >
            <Checkbox.Content>
              <Checkbox.Control
                className="dark:bg-zinc-800! bg-slate-200! dark:before:bg-blue-400 before:bg-blue-400!
              "
              >
                <Checkbox.Indicator>
                  {({ isSelected }) =>
                    isSelected ? <Check size={14} /> : null
                  }
                </Checkbox.Indicator>
              </Checkbox.Control>
              <span className="text-sm">{label}</span>
            </Checkbox.Content>
          </Checkbox.Root>
          {fieldState.error?.message ? (
            <span className="text-xs text-danger" role="alert">
              {fieldState.error.message}
            </span>
          ) : description ? (
            <span className="text-xs text-muted">{description}</span>
          ) : null}
        </div>
      )}
    />
  );
}

// FormField select
export type SelectOption = {
  value: string | number;
  label: string;
  isDisabled?: boolean;
};

export type FormSelectProps<T extends FieldValues> = BaseFieldProps<T> & {
  options: SelectOption[];
  placeholder?: string;
  onChange?: (value: string | number | null) => void;
};

export function FormSelect<T extends FieldValues>({
  control,
  name,
  label,
  options,
  placeholder,
  description,
  isDisabled,
  isRequired,
  onChange,
}: FormSelectProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Select.Root
          name={field.name}
          selectedKey={field.value ?? null}
          onSelectionChange={(key) => {
            field.onChange(key);
            onChange?.((key as string | number | null) ?? null);
          }}
          onBlur={field.onBlur}
          isInvalid={!!fieldState.error}
          isDisabled={isDisabled}
          isRequired={isRequired}
          // placeholder = texto cuando no hay nada elegido: va en el
          // Select (el Value no acepta placeholder).
          placeholder={placeholder}
          fullWidth
          className="flex flex-col gap-1.5"
        >
          <Label className={labelClassName}>{label}</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {options.map((opt) => (
                <ListBox.Item
                  key={opt.value}
                  id={opt.value}
                  textValue={opt.label}
                  isDisabled={opt.isDisabled}
                >
                  {opt.label}
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
          {description && !fieldState.error && (
            <Description>{description}</Description>
          )}
          <FieldError>{fieldState.error?.message}</FieldError>
        </Select.Root>
      )}
    />
  );
}
