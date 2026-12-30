import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { getApiErrorMessage, getApiFieldErrors } from "../../../lib/api-error";
import {
  formValuesToCreatePayload,
  formValuesToUpdatePayload,
  productToFormValues,
} from "../api";
import {
  buildVariantCombinations,
  computePriceRange,
  isLowStockVariant,
  isOutOfStockVariant,
  lowStockCountOf,
  MAX_ATTRIBUTES,
  MAX_VARIANTS,
  totalStockOf,
  variantLabel,
  type Product,
  type ProductFormValues,
} from "../types";
import { zodResolver } from "@hookform/resolvers/zod";
import { productFormDefaults, productFormSchema } from "../schemas";
import { useCreateProduct, useUpdateProduct } from "../mutations";
import {
  Button,
  Card,
  Chip,
  FieldError,
  Label,
  NumberField,
} from "@heroui/react";
import { formatMoney } from "../../../lib/format";
import { Plus, Sparkles, X } from "lucide-react";
import { FormCheckbox, FormField } from "../../../components/ui/FormField";
import { OptionGroupCard } from "./OptionGroupCard";
import { useState } from "react";
import { AttributeEditor } from "./AttributeEditor";
import { ResultDialog } from "../../../components/ui/ResultDialog";
import { SectionHeader } from "./SectionHeader";

// ProductFormProps = propiedades del formulario.
interface ProductFormProps {
  product?: Product | null; // product = artículo a editar (ya cargado). Sin él, el formulario es de alta.
  onSuccess: () => void; // onSuccess = alGuardar: el artículo se guardó; el padre cierra el modal.
  onClose: () => void; // onClose = alCancelar: cierra el modal sin guardar.
}

export const ProductForm = ({
  product,
  onSuccess,
  onClose,
}: ProductFormProps) => {
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const isSaving = createProduct.isPending || updateProduct.isPending;

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    setError,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: product ? productToFormValues(product) : productFormDefaults,
  });

  // useFieldArray = arreglos dinámicos: variantes y grupos de opciones.
  const {
    fields: variantFields,
    append: appendVariants,
    remove: removeVariant,
  } = useFieldArray({ control, name: "variants" });
  const {
    fields: groupFields,
    append: appendGroup,
    remove: removeGroup,
  } = useFieldArray({ control, name: "optionGroups" });

  // useWatch = valores actuales para la vista previa y las etiquetas
  // de stock bajo (se recalculan en cada tecla, sin mandar nada).
  const watched = useWatch({ control });
  const isActive = watched.isActive ?? true;
  const alertThreshold = watched.alertThreshold ?? 0;
  const variants = watched.variants ?? [];
  const optionGroups = watched.optionGroups ?? [];
  const attributeNames = watched.attributeNames ?? [];
  const attributeValues = watched.attributeValues ?? [];
  const simpleStock = watched.stock ?? 0;
  const hasVariants = variantFields.length > 0;
  const totalStock = totalStockOf(variants);
  const lowCount = isActive ? lowStockCountOf(variants, alertThreshold) : 0;

  // Stock bajo del artículo sin variantes (pieza única): la misma
  // regla de la vista previa (queda algo, pero en el umbral o menos).
  const simpleLowStock =
    !hasVariants &&
    isActive &&
    simpleStock > 0 &&
    simpleStock <= alertThreshold;
  const simpleOutOfStock = !hasVariants && isActive && simpleStock <= 0;
  const priceRange = computePriceRange(watched.pricePesos ?? 0, optionGroups);
  const rootServerError = (
    errors.root as { server?: { message?: string } } | undefined
  )?.server?.message;

  const [result, setResult] = useState<
    | { kind: "success"; name: string }
    | { kind: "error"; message: string }
    | null
  >(null);

  const handleResultClose = (open: boolean) => {
    if (open) return;
    const wasSuccess = result?.kind === "success";
    setResult(null);
    if (wasSuccess) onSuccess();
  };
  // combinationError = mensaje cuando "Generar combinaciones" no puede
  // crear nada (sin valores, todo ya generado, o más de 200 variantes).
  const [combinationError, setCombinationError] = useState<string | null>(null);

  // canGenerate = ¿hay al menos un atributo con nombre y valores?
  // Si no, el botón de generar no tiene nada que cruzar.
  const canGenerate = attributeNames.some(
    (name, index) =>
      name.trim() !== "" && (attributeValues[index] ?? []).length > 0,
  );

  // generateCombinations = generar las combinaciones que faltan a
  // partir de los valores elegidos por atributo. Nunca duplica ni
  // borra la existencia ya escrita (buildVariantCombinations salta
  // las que ya existen). El tope es MAX_VARIANTS (200, lo mismo que
  // valida el backend).
  const generateCombinations = () => {
    const combos = buildVariantCombinations(
      getValues("attributeNames"),
      getValues("attributeValues"),
      getValues("variants"),
    );
    if (combos.length === 0) {
      setCombinationError(
        "No hay combinaciones nuevas: elige valores para cada atributo o ya están todas generadas.",
      );
      return;
    }
    if (getValues("variants").length + combos.length > MAX_VARIANTS) {
      setCombinationError(
        `Demasiadas variantes: el máximo es ${MAX_VARIANTS}. Quita valores o atributos.`,
      );
      return;
    }
    setCombinationError(null);
    appendVariants(combos);
  };

  // addAttribute = agregar un atributo vacío (el usuario le pone el
  // nombre: Talla, Tamaño, Capacidad, Material, Papel, Acabado...).
  const addAttribute = () => {
    const names = getValues("attributeNames");
    if (names.length >= MAX_ATTRIBUTES) return;
    setValue("attributeNames", [...names, ""], { shouldValidate: true });
    setValue("attributeValues", [...getValues("attributeValues"), []], {
      shouldValidate: true,
    });
  };

  // applyFieldErrors = mapear los errores 422 del backend
  // (errors: { campo: mensaje }) a los campos del formulario.
  // priceCents es el campo de la API; en el formulario es pricePesos.
  // Los errores de variantes/grupos (que no tienen campo simple) quedan
  // como error general arriba del formulario.
  const applyFieldErrors = (error: unknown) => {
    const fieldErrors = getApiFieldErrors(error);
    const mapping: Record<
      string,
      | "name"
      | "description"
      | "sku"
      | "pricePesos"
      | "alertThreshold"
      | "isActive"
    > = {
      name: "name",
      description: "description",
      sku: "sku",
      priceCents: "pricePesos",
      alertThreshold: "alertThreshold",
      isActive: "isActive",
    };
    let mapped = false;
    for (const [apiField, message] of Object.entries(fieldErrors)) {
      const formField = mapping[apiField];
      if (formField) {
        setError(formField, { message });
        mapped = true;
      }
    }
    if (!mapped) {
      setError("root.server", {
        message: Object.values(fieldErrors)[0] ?? getApiErrorMessage(error),
      });
    }
  };

  // onSubmit = enviar: convertir a centavos y mandar crear o actualizar.
  // Al éxito, el padre cierra el modal (la lista se actualiza sola por
  // la invalidación de la mutación).
  const onSubmit = (values: ProductFormValues) => {
    const savedName = values.name.trim();
    const showError = (error: unknown) => {
      applyFieldErrors(error);
      setResult({ kind: "error", message: getApiErrorMessage(error) });
    };

    if (product) {
      updateProduct.mutate(
        { id: product.id, payload: formValuesToUpdatePayload(values) },
        {
          onSuccess: () => setResult({ kind: "success", name: savedName }),
          onError: showError,
        },
      );
    } else {
      createProduct.mutate(formValuesToCreatePayload(values), {
        onSuccess: () => setResult({ kind: "success", name: savedName }),
        onError: showError,
      });
    }
  };

  // resultTitle / resultDescription = textos del diálogo de resultado.
  const resultTitle =
    result?.kind === "success"
      ? product
        ? "¡Cambios guardados!"
        : "¡Artículo guardado!"
      : product
        ? "No se pudieron guardar los cambios"
        : "No se pudo guardar el artículo";
  const resultDescription =
    result?.kind === "success"
      ? product
        ? `Los cambios de "${result.name}" quedaron guardados en el catálogo.`
        : `"${result.name}" quedó registrado en el catálogo.`
      : result?.message;

  return (
    <>
      <form
        id="product-form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-6"
      >
        {rootServerError && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {rootServerError}
          </p>
        )}

        {/* Datos del artículo ------------------------------------------------ */}
        <section className="flex flex-col gap-3">
          <SectionHeader step={1} title="Datos del artículo" />
          <FormField
            control={control}
            name="name"
            label="Nombre del artículo"
            placeholder="Playera Niño..."
            isRequired
          />
          <FormField
            control={control}
            name="description"
            type="textarea"
            label="Descripción"
            placeholder="Playera de algodón, ideal para sublimado y DTF."
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={control}
              name="sku"
              label="SKU"
              placeholder="PLA-NINO-001"
              description="Opcional: clave interna del artículo."
            />
            <FormField
              control={control}
              name="pricePesos"
              type="number"
              label="Precio base por pieza ($)"
              min={0}
              step={0.01}
              decimals={2}
              isRequired
            />
          </div>
          <FormField
            control={control}
            name="alertThreshold"
            type="number"
            label="Avisar de stock bajo cuando queden (uds.)"
            min={0}
            description="La alerta de stock bajo solo aplica mientras el artículo está activo. En pausa no se alerta."
          />
          <FormCheckbox
            control={control}
            name="isActive"
            label="Activo en catálogo"
            description="Si lo pausas, no aparece en el formulario de pedidos y no genera alertas de stock bajo, hasta que lo reactives."
          />
        </section>

        {/* Variantes ---------------------------------------------------------- */}
        <section className="flex flex-col gap-3">
          <SectionHeader
            step={2}
            title="Variantes y existencia"
            description="Cada variante es una combinación de los atributos del artículo, con su propia existencia. Los atributos son libres: Playera lleva Color + Talla, Taza Color + Tamaño, Termo Color + Capacidad, Llavero Material + Forma, Tarjeta Tamaño + Papel + Acabado. Agrega los atributos que necesite este artículo, elige sus valores y genera las combinaciones."
          />
          {attributeNames.map((_, index) => (
            <AttributeEditor
              key={`attribute-${index}`}
              control={control}
              index={index}
              setValue={setValue}
              getValues={getValues}
            />
          ))}
          <Button
            type="button"
            variant="secondary"
            onPress={addAttribute}
            isDisabled={isSaving || attributeNames.length >= MAX_ATTRIBUTES}
          >
            <Plus size={16} /> Agregar atributo
          </Button>
          {attributeNames.length > 0 && (
            <>
              <Button
                type="button"
                variant="secondary"
                onPress={generateCombinations}
                isDisabled={isSaving || !canGenerate}
              >
                <Sparkles size={16} />
                Generar combinaciones
              </Button>
              {combinationError && (
                <p role="alert" className="text-xs text-danger">
                  {combinationError}
                </p>
              )}
            </>
          )}
          {attributeNames.length === 0 && (
            <>
              <FormField
                control={control}
                name="stock"
                type="number"
                label="Existencia general (uds.)"
                min={0}
                description="Sin atributos, el artículo se vende como pieza única y la existencia se lleva aquí, no por variante."
              />
              <p className="text-sm text-muted">
                Si luego quieres variantes (Color, Tamaño, Capacidad…), agrega
                un atributo arriba.
              </p>
            </>
          )}

          {attributeNames.length > 0 && variantFields.length === 0 ? (
            <p className="text-sm text-muted">
              Aún no hay variantes. Elige valores de atributo y pulsa “Generar
              combinaciones”.
            </p>
          ) : (
            variantFields.length > 0 && (
              <div className="flex flex-col gap-2">
                {variantFields.map((field, index) => {
                  const stock = variants[index]?.stock ?? 0;
                  const duplicateError = (
                    errors.variants?.[index]?.attributes as
                      | { message?: string }
                      | undefined
                  )?.message;
                  return (
                    <div
                      key={field.id}
                      className="flex flex-wrap items-center gap-2 rounded-lg border bg-white border-slate-200 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900/50"
                    >
                      <span className="min-w-28 flex-1 text-sm font-medium">
                        {variantLabel(field.attributes)}
                      </span>
                      {/* Etiquetas de stock: solo cuando el artículo está activo. */}
                      {isActive && isOutOfStockVariant(stock) && (
                        <Chip color="danger">Agotado</Chip>
                      )}
                      {isActive && isLowStockVariant(stock, alertThreshold) && (
                        <Chip color="warning">¡Stock bajo!</Chip>
                      )}
                      <Controller
                        control={control}
                        name={`variants.${index}.stock`}
                        render={({ field: stockField, fieldState }) => (
                          <NumberField.Root
                            name={stockField.name}
                            value={stockField.value ?? undefined}
                            onChange={(value) =>
                              stockField.onChange(
                                Number.isNaN(value) ? undefined : value,
                              )
                            }
                            onBlur={stockField.onBlur}
                            isInvalid={!!fieldState.error}
                            isDisabled={isSaving}
                            minValue={0}
                            formatOptions={{ useGrouping: false }}
                            className="flex w-32 flex-col gap-1"
                          >
                            <Label className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                              Existencia
                            </Label>
                            <NumberField.Group>
                              <NumberField.DecrementButton />
                              <NumberField.Input
                                aria-label={`Existencia de ${variantLabel(field.attributes)}`}
                              />
                              <NumberField.IncrementButton />
                            </NumberField.Group>
                            <FieldError>{fieldState.error?.message}</FieldError>
                          </NumberField.Root>
                        )}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        aria-label={`Quitar variante ${variantLabel(field.attributes)}`}
                        onPress={() => removeVariant(index)}
                        isDisabled={isSaving}
                      >
                        <X size={16} />
                      </Button>
                      {duplicateError && (
                        <p role="alert" className="w-full text-xs text-danger">
                          {duplicateError}
                        </p>
                      )}
                    </div>
                  );
                })}
                <p className="text-sm text-muted">
                  Existencia total:{" "}
                  <strong className="text-foreground">{totalStock} uds.</strong>{" "}
                  en {variantFields.length} variante(s).
                  {isActive && lowCount > 0 && (
                    <>
                      {" "}
                      <strong className="text-amber-700 dark:text-amber-300">
                        {lowCount} en stock bajo.
                      </strong>
                    </>
                  )}
                </p>
              </div>
            )
          )}
        </section>

        {/* Opciones que cambian el precio ------------------------------------- */}
        <section className="flex flex-col gap-3">
          <SectionHeader
            step={3}
            title="Opciones que cambian el precio"
            description="Cada grupo es una característica que el cliente elige al pedir el artículo. El aumento se suma al precio base por pieza."
          />

          {groupFields.map((field, index) => (
            <OptionGroupCard
              key={field.id}
              control={control}
              index={index}
              isDisabled={isSaving}
              groupOptionsError={
                (
                  errors.optionGroups?.[index]?.options as
                    | { message?: string }
                    | undefined
                )?.message
              }
              onRemove={() => removeGroup(index)}
            />
          ))}
          <Button
            type="button"
            variant="secondary"
            onPress={() =>
              appendGroup({
                name: "",
                type: "SINGLE",
                required: false,
                options: [{ label: "", deltaPesos: 0 }],
              })
            }
            isDisabled={isSaving}
          >
            <Plus size={16} /> Agregar grupo de opciones
          </Button>
        </section>

        {/* Vista previa en vivo ----------------------------------------------- */}
        <Card.Root>
          <Card.Header>
            <Card.Title>Vista previa</Card.Title>
            <Card.Description>
              Se actualiza conforme llenas el formulario.
            </Card.Description>
          </Card.Header>
          <Card.Content>
            <dl className="flex flex-col gap-1 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Artículo</dt>
                <dd className="font-medium">
                  {watched.name?.trim() || "Sin nombre"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Precio base</dt>
                <dd className="font-medium">
                  {formatMoney((watched.pricePesos ?? 0) * 100)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Precio por pieza con opciones</dt>
                <dd className="font-medium" data-testid="price-range-preview">
                  {priceRange.minPesos === priceRange.maxPesos
                    ? formatMoney(priceRange.minPesos * 100)
                    : `desde ${formatMoney(priceRange.minPesos * 100)} hasta ${formatMoney(priceRange.maxPesos * 100)}`}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Variantes / existencia</dt>
                <dd className="font-medium">
                  {hasVariants
                    ? `${variantFields.length} · ${totalStock} uds.`
                    : `Sin variantes · ${simpleStock} uds.`}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Grupos de opciones</dt>
                <dd className="font-medium">{groupFields.length}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Alertas de stock bajo</dt>
                <dd className="font-medium">
                  {!isActive
                    ? "En pausa — no se generan alertas"
                    : hasVariants
                      ? lowCount > 0
                        ? `${lowCount} variante(s) en stock bajo`
                        : "Sin alertas"
                      : simpleOutOfStock
                        ? "Agotado"
                        : simpleLowStock
                          ? "Stock bajo"
                          : "Sin alertas"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Estado</dt>
                <dd>
                  <Chip color={isActive ? "success" : "default"}>
                    {isActive ? "Activo en catálogo" : "En pausa"}
                  </Chip>
                </dd>
              </div>
            </dl>
          </Card.Content>
        </Card.Root>

        {/* Acciones ------------------------------------------------------------- */}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onPress={onClose}
            isDisabled={isSaving}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isPending={isSaving}>
            {product ? "Guardar cambios" : "Guardar artículo"}
          </Button>
        </div>
      </form>
      {/* Diálogo de resultado: éxito o error al guardar. */}
      {result && (
        <ResultDialog
          isOpen
          onOpenChange={handleResultClose}
          kind={result.kind}
          title={resultTitle}
          description={resultDescription}
          onConfirm={() => handleResultClose(false)}
        />
      )}
    </>
  );
};
