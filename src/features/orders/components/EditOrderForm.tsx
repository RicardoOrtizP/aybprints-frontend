import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import {
  computeAlreadyPaidCents,
  computeOrderSummary,
  type OrderSummary,
} from "../lib/order-totals";
import { editOrderSchema, type EditOrderFormValues } from "../schemas";
import { DISCOUNT_TYPE_LABELS, getItemSnapshot, type Order } from "../types";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  centsToPesos,
  formatDateTime,
  formatMoney,
  todayInputDate,
  toInputDate,
} from "../../../lib/format";
import { useMemo } from "react";
import {
  Button,
  Card,
  FieldError,
  Input,
  Label,
  TextField,
} from "@heroui/react";
import { OrderItemsSection } from "./OrderItemsSection";
import { FormField, FormSelect } from "../../../components/ui/FormField";
import { useProducts } from "../../inventory/queries";
import { BillingSection } from "./BillingSection";

/**
 * buildEditOrderDefaults = construirValoresInicialesDeEdicion
 * Convierte un pedido de la API (centavos, fecha ISO) a los valores del
 * formulario de edición (pesos, fecha YYYY-MM-DD). El descuento guardado
 * como monto se reconstruye: porcentaje desde el subtotal original, o
 * pesos si era monto fijo.
 */
const buildEditOrderDefaults = (order: Order): EditOrderFormValues => {
  // Porcentaje original: descuento en centavos / subtotal original.
  const discountValue =
    order.discountType === "PORCENTAJE" && order.subtotalCents > 0
      ? Math.round((order.discountCents * 100) / order.subtotalCents)
      : order.discountType === "MONTO_FIJO"
        ? centsToPesos(order.discountCents)
        : 0;
  // Fecha prevista en YYYY-MM-DD para el input type="date".
  const deliveryDate = order.expectedDeliveryDate
    ? new Date(order.expectedDeliveryDate)
    : null;
  return {
    items: order.items.map((it) => {
      // Foto guardada (solo artículos de catálogo): la variante elegida,
      // las opciones por grupo y los extras se precargan tal cual se
      // guardaron. Los grupos obligatorios / texto se completan al
      // cargar el detalle del producto (OrderItemsSection): si una
      // opción guardada ya no existe en el catálogo, se poda y zod
      // obliga a elegirla de nuevo (el 422 del backend no llega a
      // dispararse; el error del backend, si llega por otra razón, lo
      // muestra el diálogo de error del modal con el formulario intacto).
      const snapshot = getItemSnapshot(it);
      return {
        name: it.name,
        description: it.description ?? "",
        quantity: it.quantity,
        dimensions: it.size ?? "",
        material: it.material ?? "",
        color: it.color ?? "",
        productId: it.productId ?? "",
        variantId: snapshot?.variant?.id ?? it.variantId ?? "",
        configuration: (snapshot?.groups ?? []).map((g) => ({
          groupId: g.groupId,
          optionId: g.optionId,
          text: g.text ?? "",
        })),
        extras: (snapshot?.extras ?? []).map((e) => ({
          detail: e.detail,
          costPesos: centsToPesos(e.priceDeltaCents),
        })),
        variantRequired: false,
        requiredGroupIds: [],
        textGroupIds: [],
        unitPricePesos: centsToPesos(it.unitPriceCents),
      };
    }),
    discountType: order.discountType,
    discountValue,
    needsInvoice: order.needsInvoice,
    billingRazonSocial: order.billingRazonSocial ?? "",
    billingRfc: order.billingRfc ?? "",
    billingRegimenFiscal: order.billingRegimenFiscal ?? "",
    billingUsoCfdi: order.billingUsoCfdi ?? "",
    expectedDeliveryDate:
      deliveryDate && !Number.isNaN(deliveryDate.getTime())
        ? toInputDate(deliveryDate)
        : "",
  };
};

// EditOrderFormProps = propiedades del formulario de edición de pedido.
interface EditOrderFormProps {
  // order = pedido a editar (ya cargado por el modal).
  order: Order;
  // onClose = alCerrar: cierra el modal (botón "Cancelar").
  onClose: () => void;
  // onReview = alRevisar: el formulario es válido; el modal guarda.
  onReview: (values: EditOrderFormValues, summary: OrderSummary) => void;
}

export const EditOrderForm = ({
  order,
  onClose,
  onReview,
}: EditOrderFormProps) => {
  // Catálogo para el select de producto de cada artículo: solo activos.
  const { data: productsPage } = useProducts({ isActive: true });
  const products = productsPage?.data ?? [];

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<EditOrderFormValues>({
    resolver: zodResolver(editOrderSchema),
    defaultValues: buildEditOrderDefaults(order),
    mode: "all",
  });

  // useFieldArray = arreglo dinámico de artículos (agregar/quitar).
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  // useWatch = observar: valores actuales para el resumen en vivo.
  const watched = useWatch({ control });
  const items = watched.items ?? [];

  // Ya aportado (anticipo + abonos de crédito): total mínimo permitido.
  // Ver computeAlreadyPaidCents: se deduce de total − saldo.
  const alreadyPaidCents = useMemo(
    () => computeAlreadyPaidCents(order),
    [order],
  );

  // Resumen en vivo con el helper compartido (un solo lugar de cálculo).
  // depositPesos es 0 aquí: el anticipo no se edita, solo se muestra aparte.
  const summary = useMemo(
    () =>
      computeOrderSummary({
        items,
        discountType: watched.discountType ?? "SIN_DESCUENTO",
        discountValue: watched.discountValue ?? 0,
        depositPesos: 0,
        needsInvoice: watched.needsInvoice ?? false /*order.needsInvoice*/,
      }),
    [items, watched.discountType, watched.discountValue, watched.needsInvoice],
  );

  // Validación visible antes de guardar: el total no puede bajar de lo aportado.
  const belowMinimum = summary.totalCents < alreadyPaidCents;

  // onSubmit = alEnviar: el formulario ya es válido (zod); el modal guarda.
  // Doble candado: el botón ya está deshabilitado, pero no se envía nada
  // por debajo del mínimo aunque el formulario se envíe por otro camino.
  const onSubmit = (values: EditOrderFormValues) => {
    if (summary.totalCents < alreadyPaidCents) return;
    onReview(values, summary);
  };

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <div className="flex flex-col gap-4">
        {/* Lo ya aportado y el mínimo: siempre visibles, no solo al guardar. */}
        <Card.Root className="border-blue-200 bg-blue-50 dark:border-zinc-900 dark:bg-zinc-900">
          <Card.Content className="flex flex-col gap-1 px-6 py-4 text-sm">
            <div className="flex justify-between">
              <span>Ya aportado (anticipo + abonos de crédito)</span>
              <span className="font-semibold">
                {formatMoney(alreadyPaidCents)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Total mínimo permitido</span>
              <span className="font-semibold">
                {formatMoney(alreadyPaidCents)}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              El nuevo total no puede quedar por debajo de lo que el cliente ya
              pagó. Si el total calculado es menor, ajusta los artículos o el
              descuento.
            </p>
          </Card.Content>
        </Card.Root>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-400">
            Cliente
          </p>
          <p className="mt-1 font-medium text-slate-900 dark:text-zinc-100">
            {order.customer.name}
          </p>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            {order.customer.phone}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
            Folio {order.folio} · Registrada el{" "}
            {formatDateTime(order.createdAt)}
          </p>
        </div>

        <OrderItemsSection
          control={control}
          errors={errors}
          fields={fields}
          append={append}
          remove={remove}
          products={products}
          watchedItems={items}
          setValue={setValue}
        />

        <div className="border rounded-xl bg-white dark:bg-zinc-900/50">
          <Card.Header className="px-6 pt-5">
            <div className="text-zinc-900 dark:text-zinc-300 font-bold mb-3">
              Descuento y entrega
            </div>
          </Card.Header>
          <Card.Content className="flex flex-col gap-3 px-6 pb-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormSelect
                control={control}
                name="discountType"
                label="Tipo de descuento"
                options={Object.entries(DISCOUNT_TYPE_LABELS).map(
                  ([value, label]) => ({ value, label }),
                )}
              />
              {(watched.discountType ?? "SIN_DESCUENTO") !==
                "SIN_DESCUENTO" && (
                <FormField
                  control={control}
                  name="discountValue"
                  label={
                    watched.discountType === "PORCENTAJE"
                      ? "Porcentaje de descuento (%)"
                      : "Monto de descuento ($)"
                  }
                  type="number"
                  step={0.01}
                  decimals={2}
                />
              )}
            </div>
            <Controller
              name="expectedDeliveryDate"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  name={field.name}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  isInvalid={!!fieldState.error}
                  className="max-w-xs"
                >
                  <Label>Fecha de entrega prevista</Label>
                  <Input type="date" min={todayInputDate()} />
                  <FieldError>{fieldState.error?.message}</FieldError>
                </TextField>
              )}
            />
            {/* <FormField
              control={control}
              name="notes"
              label="Notas"
              type="textarea"
              rows={2}
            /> */}
          </Card.Content>
        </div>

        {/* Datos fiscales editables: la misma BillingSection de crear,
            precargada; incompletos avisan pero no bloquean. */}
        <Card.Root>
          <Card.Header className="px-6 pt-5">
            <Card.Title>Datos fiscales</Card.Title>
          </Card.Header>
          <Card.Content className="px-6 pb-6">
            <BillingSection
              control={control}
              needsInvoice={watched.needsInvoice ?? false}
            />
          </Card.Content>
        </Card.Root>

        {/* Resumen en vivo + validación del mínimo antes de guardar. */}
        <div className="border bg-white rounded-xl dark:bg-zinc-900/50">
          <Card.Header className="px-6 pt-5">
            <div className="text-zinc-900 dark:text-zinc-300 font-bold mb-3">
              Resumen
            </div>
          </Card.Header>
          <Card.Content className="flex flex-col gap-1 px-6 pb-6 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatMoney(summary.subtotalCents)}</span>
            </div>
            <div className="flex justify-between">
              <span>Descuento</span>
              <span className="text-red-600">
                − {formatMoney(summary.discountCents)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>
                IVA 16% {watched.needsInvoice ? "" : "(solo si se factura)"}
              </span>
              <span>{formatMoney(summary.ivaCents)}</span>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-bold">
              <span>Total calculado</span>
              <span>{formatMoney(summary.totalCents)}</span>
            </div>
            <div className="flex justify-between">
              <span>Ya aportado</span>
              <span>{formatMoney(alreadyPaidCents)}</span>
            </div>
            {belowMinimum && (
              <p className="mt-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                El total calculado ({formatMoney(summary.totalCents)}) queda por
                debajo de lo ya aportado ({formatMoney(alreadyPaidCents)}).
                Ajusta los artículos o el descuento antes de guardar.
              </p>
            )}
          </Card.Content>
        </div>

        <div className="flex gap-2">
          <Button
            type="submit"
            variant="primary"
            isDisabled={belowMinimum}
            className="flex-1"
          >
            Guardar cambios
          </Button>
          <Button variant="secondary" onPress={onClose}>
            Cancelar
          </Button>
        </div>
      </div>
    </form>
  );
};
