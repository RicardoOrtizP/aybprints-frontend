import type {
  Control,
  FieldErrors,
  UseFieldArrayRemove,
  UseFormSetValue,
} from "react-hook-form";
import type { OrderItemFormValues } from "../schemas";
import type { Product } from "../../inventory/types";
import { Button, Card } from "@heroui/react";
import { Plus, Trash2 } from "lucide-react";
import { centsToPesos, formatMoney, pesosToCents } from "../../../lib/format";
import { FormField, FormSelect } from "../../../components/ui/FormField";

// forma minima del formulario solo el campo items
type ItemsForm = { items: OrderItemFormValues[] };

// tform tipo del formuario que usa esta seccion
interface Props<TForm extends ItemsForm> {
  control: Control<TForm>;
  errors: FieldErrors<TForm>;
  fields: { id: string }[];
  append: (item: OrderItemFormValues) => void;
  remove: UseFieldArrayRemove;
  products: Product[];
  watchedItems: Partial<OrderItemFormValues>[];
  setValue: UseFormSetValue<TForm>;
}

export const emptyOrderItem: OrderItemFormValues = {
  name: "",
  description: "",
  quantity: 1,
  size: "",
  material: "",
  color: "",
  productId: "",
  unitPricePesos: 0,
};

export const OrderItemsSection = <TForm extends ItemsForm>({
  control,
  errors,
  fields,
  append,
  remove,
  products,
  watchedItems,
  setValue,
}: Props<TForm>) => {
  const itemsControl = control as unknown as Control<ItemsForm>;
  const itemsSetValue = setValue as unknown as UseFormSetValue<ItemsForm>;
  // Mensaje de error del arreglo completo minimo 1 / máximo 20 articulos
  const itemsErrorMessage = (
    errors.items as unknown as { message?: string } | undefined
  )?.message;

  return (
    <div className="">
      <div className="flex items-center justify-between px-2 pt-3 mb-1">
        <span className="font-semibold text-lg">Artículos</span>
        <Button
          size="sm"
          variant="secondary"
          onPress={() => append({ ...emptyOrderItem })}
        >
          <Plus size={16} /> Agregar artículo
        </Button>
      </div>
      <div className="flex flex-col gap-4 pb-1 ">
        {itemsErrorMessage && (
          <p className="text-sm text-red-600">{itemsErrorMessage}</p>
        )}
        {fields.map((item, index) => {
          // Subtotal de la línea en vivo: cantidad × costo unitario.
          const lineSubtotal =
            (watchedItems[index]?.unitPricePesos ?? 0) *
            (watchedItems[index]?.quantity ?? 0);
          const selectedProduct = products.find(
            (p) => p.id === watchedItems[index]?.productId,
          );
          const fieldPath = <K extends keyof OrderItemFormValues>(name: K) =>
            `items.${index}.${name}` as `items.${number}.${K}`;
          return (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-zinc-200 dark:bg-zinc-900/50 dark:border-zinc-900 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">
                  Artículo {index + 1}
                </span>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="Quitar artículo"
                  isDisabled={fields.length <= 1}
                  onPress={() => remove(index)}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {/* <FormSelect
                  control={itemsControl}
                  name={fieldPath("productId")}
                  label="Producto del catálogo (opcional)"
                  placeholder="Artículo desde cero"
                  options={products.map((p) => ({
                    value: p.id,
                    label: `${p.name} — ${formatMoney(p.priceCents)} (stock: ${p.stock})`,
                  }))}
                  onChange={(id) => {
                    const product = products.find((p) => p.id === id);
                    if (product) {
                      itemsSetValue(fieldPath("name"), product.name, {
                        shouldValidate: true,
                      });
                      itemsSetValue(
                        fieldPath("unitPricePesos"),
                        centsToPesos(product.priceCents),
                        {
                          shouldValidate: true,
                        },
                      );
                    }
                  }}
                /> */}
                <FormField
                  control={itemsControl}
                  name={fieldPath("name")}
                  label="Nombre del artículo"
                  placeholder="Ej. Termo personalizado"
                  isRequired
                />
                <FormField
                  control={itemsControl}
                  name={fieldPath("material")}
                  isRequired
                  label="Material"
                  placeholder="Ej. Acero inoxidable"
                />
              </div>
              {selectedProduct && (
                <p className="text-xs text-slate-500">
                  Producto base: {selectedProduct.name} — stock disponible:{" "}
                  {selectedProduct.stock}. Al confirmar la orden se descuentan
                  las unidades asignadas.
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField
                  control={itemsControl}
                  name={fieldPath("size")}
                  isRequired
                  label="Medidas / talla"
                  placeholder="Ej. 20x20 cm / M"
                />
                <FormField
                  control={itemsControl}
                  name={fieldPath("color")}
                  isRequired
                  label="Color"
                  placeholder="Ej. Negro"
                />
              </div>
              <FormField
                control={itemsControl}
                name={fieldPath("description")}
                label="Descripción o especificaciones"
                type="textarea"
                isRequired
                rows={2}
              />
              <div className="grid gap-3 sm:grid-cols-3">
                {/* Sin min: el zod min(1) debe poder mostrar su error en
                    español; con minValue el NumberField rechazaría el 0. */}
                <FormField
                  control={itemsControl}
                  name={fieldPath("quantity")}
                  label="Cantidad"
                  type="number"
                  step={1}
                  isRequired
                />
                <FormField
                  control={itemsControl}
                  name={fieldPath("unitPricePesos")}
                  label="Costo unitario ($)"
                  type="number"
                  step={0.01}
                  decimals={2}
                  isRequired
                />
                <div className="flex flex-col justify-end pb-1">
                  <span className="text-xs text-slate-500">
                    Subtotal del artículo
                  </span>
                  <span className="font-semibold">
                    {formatMoney(pesosToCents(lineSubtotal))}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
