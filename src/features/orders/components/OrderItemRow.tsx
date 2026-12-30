import { useEffect, useMemo } from "react";
import type {
  OrderItemConfigurationFormValues,
  OrderItemExtraFormValues,
  OrderItemFormValues,
} from "../schemas";
import {
  computeCatalogUnitPricePesos,
  missingConfigurationMessages,
  type RowProps,
} from "./OrderItemsSection";
import { useProduct } from "../../inventory/queries";
import { Button } from "@heroui/react";
import { Plus, Trash2 } from "lucide-react";
import { FormField, FormSelect } from "../../../components/ui/FormField";
import { centsToPesos, formatMoney, pesosToCents } from "../../../lib/format";
import { variantLabel } from "../../inventory/types";

export const OrderItemRow = ({
  control,
  setValue,
  index,
  fieldId,
  products,
  item,
  itemError,
  canRemove,
  onRemove,
}: RowProps) => {
  // Rutas de campo (`items.0.name`...): se tipan por nombre de campo
  // para que cada FormField infiera el valor correcto (string para
  // `name`, number para `quantity`...). El índice es variable, así que
  // la ruta se construye como literal de plantilla `items.${n}.${campo}`.
  const fieldPath = <K extends keyof OrderItemFormValues>(name: K) =>
    `items.${index}.${name}` as `items.${number}.${K}`;
  // nestedPath = ruta anidada (extras y texto de configuración): mismo
  // patrón, con el sufijo ya construido por quien la pide.
  const nestedPath = (suffix: string) =>
    `items.${index}.${suffix}` as `items.${number}.${string}`;

  const productId = item.productId || "";
  const isCatalog = !!productId;
  const selectedProduct = products.find((p) => p.id === productId);

  // Detalle del producto elegido (variantes + grupos): solo si hay
  // producto; sin producto no se pide nada (enabled: !!id en useProduct).
  const { data: detail, isPending: detailPending } = useProduct(
    productId || null,
  );
  // Normalizar lo observado (parcial profundo) a valores completos:
  // entradas sin groupId/optionId no son opciones válidas y se ignoran.
  const configuration: OrderItemConfigurationFormValues[] = (
    item.configuration ?? []
  ).filter(
    (c): c is OrderItemConfigurationFormValues => !!c.groupId && !!c.optionId,
  );
  const extras: OrderItemExtraFormValues[] = (item.extras ?? []).map((e) => ({
    detail: e.detail ?? "",
    costPesos: e.costPesos ?? 0,
  }));

  // Al cargar (o cambiar) el detalle: decirle a zod qué es obligatorio
  // para ESTE producto y podar lo que ya no existe en el catálogo
  // (variante u opción guardada que se quitó del catálogo: el usuario
  // la vuelve a elegir; el 422 del backend nunca llega a dispararse
  // porque zod bloquea el envío hasta completarla).
  // Solo se escribe cuando algo difiere, para no entrar en bucle.
  useEffect(() => {
    if (!productId || !detail) return;
    const variantRequired = detail.variants.length > 0;
    const requiredGroupIds = detail.optionGroups
      .filter((g) => g.required)
      .map((g) => g.id);
    const textGroupIds = detail.optionGroups
      .filter((g) => g.type === "TEXT")
      .map((g) => g.id);
    if (item.variantRequired !== variantRequired) {
      setValue(fieldPath("variantRequired"), variantRequired, {
        shouldValidate: false,
      });
    }
    if (
      JSON.stringify(item.requiredGroupIds ?? []) !==
      JSON.stringify(requiredGroupIds)
    ) {
      setValue(fieldPath("requiredGroupIds"), requiredGroupIds, {
        shouldValidate: false,
      });
    }
    if (
      JSON.stringify(item.textGroupIds ?? []) !== JSON.stringify(textGroupIds)
    ) {
      setValue(fieldPath("textGroupIds"), textGroupIds, {
        shouldValidate: false,
      });
    }
    // Variante guardada que ya no existe: se limpia (hay que elegir otra).
    if (
      item.variantId &&
      !detail.variants.some((v) => v.id === item.variantId)
    ) {
      setValue(fieldPath("variantId"), "", { shouldValidate: true });
    }
    // Opciones guardadas que ya no existen: se podan (el grupo
    // obligatorio queda pendiente y zod lo señala).
    const pruned = (item.configuration ?? []).filter(
      (entry): entry is OrderItemConfigurationFormValues => {
        if (!entry.groupId || !entry.optionId) return false;
        const group = detail.optionGroups.find((g) => g.id === entry.groupId);
        return !!group?.options.some((o) => o.id === entry.optionId);
      },
    );
    if (pruned.length !== (item.configuration ?? []).length) {
      setValue(fieldPath("configuration"), pruned, { shouldValidate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail, productId]);

  // Precio en vivo del artículo de catálogo: base + opciones + extras.
  // Se guarda en unitPricePesos para que el resumen y el total usen el
  // mismo número (el servidor lo recalcula al guardar: es vista previa).
  const previewPrice = useMemo(
    () => computeCatalogUnitPricePesos(detail, configuration, extras),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [detail, JSON.stringify(configuration), JSON.stringify(extras)],
  );
  useEffect(() => {
    if (!productId || !detail) return;
    if ((item.unitPricePesos ?? 0) !== previewPrice) {
      setValue(fieldPath("unitPricePesos"), previewPrice, {
        shouldValidate: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewPrice, productId, detail]);

  // Variante elegida y su stock (tope de cantidad).
  const selectedVariant = detail?.variants.find((v) => v.id === item.variantId);
  // Sin variantes, el artículo es pieza única: el tope es el stock general.
  const maxQuantity = selectedVariant?.stock ?? detail?.totalStock;
  const missing = missingConfigurationMessages(detail, item);
  // Desglose del precio en vivo (para mostrarlo bajo el configurador).
  const chosenOptions = configuration
    .map((entry) => {
      const group = detail?.optionGroups.find((g) => g.id === entry.groupId);
      const option = group?.options.find((o) => o.id === entry.optionId);
      return group && option ? { group, option, text: entry.text } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const extrasCost = extras.reduce((acc, e) => acc + (e.costPesos ?? 0), 0);
  // Subtotal de la línea en vivo: cantidad × costo unitario.
  const lineSubtotal = (item.unitPricePesos ?? 0) * (item.quantity ?? 0);

  // setConfiguration = guardar la configuración completa (una entrada
  // por opción elegida). Las selecciones se editan siempre sobre el
  // arreglo entero: así SINGLE reemplaza, MULTIPLE alterna y BOOLEAN
  // prende/apaga sin dejar entradas duplicadas.
  const setConfiguration = (next: OrderItemConfigurationFormValues[]) => {
    setValue(fieldPath("configuration"), next, { shouldValidate: true });
  };
  // toggleOption = elegir/quitar una opción según el tipo de grupo:
  // SINGLE: queda solo esta; MULTIPLE: alterna; BOOLEAN/TEXT: prende
  // o apaga (TEXT conserva el texto si ya se escribió).
  const toggleOption = (groupId: string, optionId: string, type: string) => {
    const current = configuration;
    if (type === "SINGLE") {
      setConfiguration([{ groupId, optionId }]);
      return;
    }
    const exists = current.find(
      (c) => c.groupId === groupId && c.optionId === optionId,
    );
    if (exists) {
      setConfiguration(
        current.filter(
          (c) => !(c.groupId === groupId && c.optionId === optionId),
        ),
      );
    } else if (type === "MULTIPLE") {
      setConfiguration([...current, { groupId, optionId }]);
    } else {
      // BOOLEAN y TEXT: una sola opción por grupo (se quita la anterior
      // del mismo grupo, si la había, y entra esta; el texto ya escrito
      // en ese grupo se conserva).
      const prevInGroup = current.find((c) => c.groupId === groupId);
      setConfiguration([
        ...current.filter((c) => c.groupId !== groupId),
        { groupId, optionId, text: prevInGroup?.text ?? "" },
      ]);
    }
  };
  const isOptionSelected = (groupId: string, optionId: string) =>
    configuration.some((c) => c.groupId === groupId && c.optionId === optionId);

  return (
    <div
      key={fieldId}
      className="flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-zinc-700 p-4"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">Artículo {index + 1}</span>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label="Quitar artículo"
          isDisabled={!canRemove}
          onPress={onRemove}
        >
          <Trash2 size={16} />
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormSelect
          control={control}
          name={fieldPath("productId")}
          label="Producto del catálogo (opcional)"
          placeholder="Artículo desde cero"
          options={products.map((p) => ({
            value: p.id,
            label: `${p.name} - ${formatMoney(p.priceCents)} (stock: ${p.totalStock})`,
          }))}
          onChange={(id) => {
            // Al elegir producto: nombre y precio base se copian del
            // catálogo y la configuración arranca limpia (variante,
            // opciones y extras se eligen abajo). Al volver a "desde
            // cero" se limpia lo del catálogo y el precio queda a mano.
            const product = products.find((p) => p.id === id);
            if (product) {
              setValue(fieldPath("name"), product.name, {
                shouldValidate: true,
              });
              setValue(
                fieldPath("unitPricePesos"),
                centsToPesos(product.priceCents),
                {
                  shouldValidate: true,
                },
              );
              setValue(fieldPath("variantId"), "", { shouldValidate: false });
              setValue(fieldPath("configuration"), [], {
                shouldValidate: false,
              });
              setValue(fieldPath("extras"), [], { shouldValidate: false });
              setValue(fieldPath("variantRequired"), false, {
                shouldValidate: false,
              });
              setValue(fieldPath("requiredGroupIds"), [], {
                shouldValidate: false,
              });
              setValue(fieldPath("textGroupIds"), [], {
                shouldValidate: false,
              });
            } else {
              setValue(fieldPath("variantId"), "", { shouldValidate: false });
              setValue(fieldPath("configuration"), [], {
                shouldValidate: false,
              });
              setValue(fieldPath("extras"), [], { shouldValidate: false });
              setValue(fieldPath("variantRequired"), false, {
                shouldValidate: false,
              });
              setValue(fieldPath("requiredGroupIds"), [], {
                shouldValidate: false,
              });
              setValue(fieldPath("textGroupIds"), [], {
                shouldValidate: false,
              });
            }
          }}
        />
        <FormField
          control={control}
          name={fieldPath("name")}
          label="Nombre del artículo"
          placeholder="Ej. Termo personalizado"
          isRequired
        />
      </div>
      {selectedProduct && (
        <p className="text-xs text-slate-500">
          Producto base: {selectedProduct.name} — stock disponible:{" "}
          {selectedProduct.totalStock}. Al confirmar la orden se descuentan las
          unidades asignadas.
        </p>
      )}

      {/* Configurador del catálogo: SOLO tras elegir un artículo. */}
      {isCatalog && (
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
          {detailPending && (
            <p className="text-sm text-slate-500">
              Cargando opciones del producto…
            </p>
          )}
          {detail && (
            <>
              {/* Variantes: chips con existencia; agotadas deshabilitadas. */}
              {detail.variants.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold">Variante *</span>
                  <div className="flex flex-wrap gap-2">
                    {detail.variants.map((variant) => {
                      const outOfStock = variant.stock <= 0;
                      const selected = item.variantId === variant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          // disabled={outOfStock}
                          aria-pressed={selected}
                          onClick={() => {
                            setValue(fieldPath("variantId"), variant.id, {
                              shouldValidate: true,
                            });
                            // Si la cantidad supera el stock de la
                            // variante, se baja al stock disponible.
                            if ((item.quantity ?? 1) > variant.stock) {
                              setValue(fieldPath("quantity"), variant.stock, {
                                shouldValidate: true,
                              });
                            }
                          }}
                          className={`rounded-full border px-3 py-1 text-sm ${
                            selected
                              ? "border-blue-500 bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                              : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800"
                          }  ${"" /*outOfStock ? "cursor-not-allowed opacity-40" : ""*/}`}
                        >
                          {variantLabel(variant.attributes)} (stock:{" "}
                          {variant.stock}
                          {outOfStock ? " — agotada" : ""})
                        </button>
                      );
                    })}
                  </div>
                  {itemError?.variantId?.message && (
                    <p className="text-xs text-red-600">
                      {itemError.variantId.message}
                    </p>
                  )}
                </div>
              )}

              {/* Grupos de opciones. */}
              {detail.optionGroups.map((group) => (
                <div key={group.id} className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold">
                    {group.name}
                    {group.required ? " *" : " (opcional)"}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {group.options.map((option) => {
                      const selected = isOptionSelected(group.id, option.id);
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            toggleOption(group.id, option.id, group.type)
                          }
                          className={`rounded-full border px-3 py-1 text-sm ${
                            selected
                              ? "border-blue-500 bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                              : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800"
                          }`}
                        >
                          {option.label}
                          {option.priceDeltaCents > 0
                            ? ` (+${formatMoney(option.priceDeltaCents)})`
                            : ""}
                        </button>
                      );
                    })}
                  </div>
                  {/* TEXT: al elegir la opción se pide el texto. */}
                  {group.type === "TEXT" &&
                    configuration
                      .map((entry, entryIdx) => ({ entry, entryIdx }))
                      .filter(({ entry }) => entry.groupId === group.id)
                      .map(({ entryIdx }) => (
                        <FormField
                          key={entryIdx}
                          control={control}
                          name={
                            nestedPath(
                              `configuration.${entryIdx}.text`,
                            ) as `items.${number}.configuration.${number}.text`
                          }
                          label="Texto a imprimir"
                          placeholder="Escribe el texto"
                          isRequired
                        />
                      ))}
                </div>
              ))}

              {/* Extras: detalle libre + costo adicional por pieza. */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold">Extras (opcional)</span>
                {extras.map((extra, extraIdx) => (
                  <div
                    key={extraIdx}
                    className="grid gap-2 sm:grid-cols-[1fr_140px_auto]"
                  >
                    <FormField
                      control={control}
                      name={
                        nestedPath(
                          `extras.${extraIdx}.detail`,
                        ) as `items.${number}.extras.${number}.detail`
                      }
                      label="Detalle del extra"
                      placeholder="Ej. Empaque de regalo"
                    />
                    <FormField
                      control={control}
                      name={
                        nestedPath(
                          `extras.${extraIdx}.costPesos`,
                        ) as `items.${number}.extras.${number}.costPesos`
                      }
                      label="Costo adicional ($)"
                      type="number"
                      step={0.01}
                      decimals={2}
                    />
                    <div className="flex items-end pb-1">
                      <Button
                        isIconOnly
                        size="sm"
                        variant="ghost"
                        aria-label="Quitar extra"
                        onPress={() =>
                          setValue(
                            fieldPath("extras"),
                            extras.filter((_, i) => i !== extraIdx),
                            { shouldValidate: true },
                          )
                        }
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                ))}
                <div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onPress={() =>
                      setValue(
                        fieldPath("extras"),
                        [...extras, { detail: "", costPesos: 0 }],
                        {
                          shouldValidate: true,
                        },
                      )
                    }
                  >
                    <Plus size={16} /> Agregar extra
                  </Button>
                </div>
              </div>

              {/* Desglose del precio en vivo. */}
              <div className="flex flex-col gap-0.5 rounded-lg bg-white p-3 text-sm dark:bg-slate-800">
                <div className="flex justify-between">
                  <span>Precio base</span>
                  <span>{formatMoney(detail.priceCents)}</span>
                </div>
                {chosenOptions.map(({ group, option, text }) => (
                  <div
                    key={`${group.id}-${option.id}`}
                    className="flex justify-between text-slate-600 dark:text-slate-300"
                  >
                    <span>
                      {group.name}: {option.label}
                      {text ? ` (“${text}”)` : ""}
                    </span>
                    <span>
                      {option.priceDeltaCents > 0
                        ? `+${formatMoney(option.priceDeltaCents)}`
                        : "$0.00"}
                    </span>
                  </div>
                ))}
                {extras.map((extra, i) => (
                  <div
                    key={i}
                    className="flex justify-between text-slate-600 dark:text-slate-300"
                  >
                    <span>Extra: {extra.detail || "(sin detalle)"}</span>
                    <span>
                      +{formatMoney(pesosToCents(extra.costPesos ?? 0))}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between border-t pt-1 font-semibold">
                  <span>Precio por pieza</span>
                  <span>{formatMoney(pesosToCents(previewPrice))}</span>
                </div>
              </div>

              {/* Qué falta para poder guardar este artículo. */}
              {missing.length > 0 && (
                <p className="text-sm font-medium text-red-600">
                  Falta: {missing.join(" • ")}
                </p>
              )}
              {itemError?.configuration?.message && (
                <p className="text-sm text-red-600">
                  {itemError.configuration.message}
                </p>
              )}
            </>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <FormField
          control={control}
          name={fieldPath("material")}
          label="Material"
          placeholder="Ej. Acero inoxidable"
        />
        <FormField
          control={control}
          name={fieldPath("size")}
          label="Medidas / talla"
          placeholder="Ej. 20x20 cm / M"
        />
        <FormField
          control={control}
          name={fieldPath("color")}
          label="Color"
          placeholder="Ej. Negro"
        />
      </div>
      <FormField
        control={control}
        name={fieldPath("description")}
        label="Descripción o especificaciones"
        type="textarea"
        rows={2}
        isRequired
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {/* <FormField
          control={control}
          name={fieldPath('technique')}
          label="Técnica"
          placeholder="Ej. Sublimación"
        /> */}
        {/* Sin min: el zod min(1) debe poder mostrar su error en
            español; con minValue el NumberField rechazaría el 0. */}
        <FormField
          control={control}
          name={fieldPath("quantity")}
          label="Cantidad"
          type="number"
          step={1}
          // max={maxQuantity}
          description={
            maxQuantity !== undefined
              ? `Stock disponible: ${maxQuantity}`
              : undefined
          }
          isRequired
        />
        <FormField
          control={control}
          name={fieldPath("unitPricePesos")}
          label="Costo unitario ($)"
          type="number"
          step={0.01}
          decimals={2}
          isDisabled={isCatalog}
          description={
            isCatalog ? "Calculado: base + opciones + extras" : undefined
          }
          isRequired
        />
        <div className="flex flex-col justify-end pb-1">
          <span className="text-xs text-slate-500">Subtotal del artículo</span>
          <span className="font-semibold">
            {formatMoney(pesosToCents(lineSubtotal))}
          </span>
        </div>
      </div>
    </div>
  );
};
