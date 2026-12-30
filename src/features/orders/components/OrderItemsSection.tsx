import type {
  Control,
  FieldErrors,
  UseFieldArrayRemove,
  UseFormSetValue,
} from "react-hook-form";
import type {
  OrderItemConfigurationFormValues,
  OrderItemExtraFormValues,
  OrderItemFormValues,
} from "../schemas";
import type { Product, ProductSummary } from "../../inventory/types";
import { Button } from "@heroui/react";
import { Plus } from "lucide-react";
import { centsToPesos, formatMoney, pesosToCents } from "../../../lib/format";
import { OrderItemRow } from "./OrderItemRow";

// forma minima del formulario solo el campo items
type ItemsForm = { items: OrderItemFormValues[] };

// WatchedOrderItem - articulo observado con useWatch, react-hook-form
// devuelve parciales profundos (cada campo opcional, incluidos los
// anidados de configuracion/extras)
export type WatchedOrderItem = Partial<
  Omit<OrderItemFormValues, "configuration" | "extras">
> & {
  configuration?: Partial<OrderItemConfigurationFormValues>[];
  extras?: Partial<OrderItemExtraFormValues>[];
};
// tform tipo del formuario que usa esta seccion
interface Props<TForm extends ItemsForm> {
  control: Control<TForm>;
  errors: FieldErrors<TForm>;
  fields: { id: string }[];
  append: (item: OrderItemFormValues) => void;
  remove: UseFieldArrayRemove;
  products: ProductSummary[];
  watchedItems: WatchedOrderItem[];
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
  variantId: "",
  configuration: [],
  extras: [],
  variantRequired: false,
  requiredGroupIds: [],
  textGroupIds: [],
  unitPricePesos: 0,
};

// computeCatalogUnitPricePesos = precio por pieza en vista previa:
// base del producto + deltas de las opciones elegidas + costo de extras.
// Es SOLO vista previa: el servidor recalcula el precio autoritativo.
export const computeCatalogUnitPricePesos = (
  product: Product | undefined,
  configuration: OrderItemConfigurationFormValues[] | undefined,
  extras: OrderItemExtraFormValues[] | undefined,
): number => {
  if (!product) return 0;
  const base = centsToPesos(product.priceCents);
  const optionsDelta = (configuration ?? []).reduce((acc, entry) => {
    const group = product.optionGroups.find((g) => g.id === entry.groupId);
    const option = group?.options.find((o) => o.id === entry.optionId);
    return acc + centsToPesos(option?.priceDeltaCents ?? 0);
  }, 0);
  const extrasCost = (extras ?? []).reduce(
    (acc, e) => acc + (e.costPesos ?? 0),
    0,
  );
  return base + optionsDelta + extrasCost;
};
// missingConfigurationMessages = qué falta para completar la
// configuración de un artículo de catálogo (variante, grupos
// obligatorios, texto de opciones TEXT). Se muestra en rojo en la fila;
// zod bloquea el envío con los mismos criterios (ver schemas.ts).
export const missingConfigurationMessages = (
  product: Product | undefined,
  item: WatchedOrderItem,
): string[] => {
  if (!product) return [];
  const missing: string[] = [];
  if (product.variants.length > 0 && !item.variantId) {
    missing.push("Elige la variante (color, talla...)");
  }
  for (const group of product.optionGroups) {
    if (!group.required) continue;
    const chosen = (item.configuration ?? []).some(
      (c) => c.groupId === group.id,
    );
    if (!chosen) missing.push(`Falta elegir "${group.name}" (obligatorio)`);
  }
  for (const entry of item.configuration ?? []) {
    const group = product.optionGroups.find((g) => g.id === entry.groupId);
    if (group?.type === "TEXT" && !entry.text?.trim()) {
      missing.push(`Escribe el texto de "${group.name}"`);
    }
  }
  return missing;
};

export interface RowProps {
  control: Control<ItemsForm>;
  setValue: UseFormSetValue<ItemsForm>;
  index: number;
  fieldId: string;
  products: ProductSummary[];
  item: WatchedOrderItem;
  itemError:
    | {
        message?: string;
        variantId?: { message?: string };
        configuration?: { message?: string };
      }
    | undefined;
  canRemove: boolean;
  onRemove: () => void;
}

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
          onPress={() =>
            append({ ...emptyOrderItem, configuration: [], extras: [] })
          }
        >
          <Plus size={16} /> Agregar artículo
        </Button>
      </div>
      <div className="flex flex-col gap-4 pb-1 ">
        {itemsErrorMessage && (
          <p className="text-sm text-red-600">{itemsErrorMessage}</p>
        )}
        {fields.map((item, index) => {
          // Errores zod de esta fila (variante / configuration)
          const itemError = (
            errors.items as unknown as
              | {
                  [key: number]: {
                    message?: string;
                    variantId?: { message?: string };
                    configuration?: { message?: string };
                  };
                }
              | undefined
          )?.[index];

          return (
            <OrderItemRow
              key={item.id}
              control={itemsControl}
              setValue={itemsSetValue}
              index={index}
              fieldId={item.id}
              products={products}
              item={watchedItems[index] ?? {}}
              itemError={itemError}
              canRemove={fields.length > 1}
              onRemove={() => remove(index)}
            />
          );
        })}
      </div>
    </div>
  );
};
