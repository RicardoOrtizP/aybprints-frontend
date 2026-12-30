// ---------------------------------------------------------------------------
// Tipos del catálogo configurable (A&B Prints).
//
// La API habla en centavos; el formulario trabaja en pesos (la conversión
// vive en api.ts: formValuesToCreatePayload / productToFormValues).
//
// Reglas del catálogo (acordadas con Richard):
// - NO hay campo "Tipo" ni dimensión "Línea": el artículo ES el tipo.
//   Playera Niño, Playera Hombre y Playera Mujer son tres artículos
//   separados, cada uno con su propio precio base.
// - Variantes: cada artículo define SUS PROPIOS atributos (nombres
//   libres, de 0 a 4): Playera lleva Color + Talla, Taza Color +
//   Tamaño (11 oz, 15 oz), Termo Color + Capacidad (500 ml, 1 L),
//   Llavero Material + Forma, Tarjeta Tamaño + Papel + Acabado.
//   Cada combinación lleva su propia existencia. Un artículo SIN
//   atributos no tiene variantes: se vende como pieza única y su
//   existencia es el stock general del artículo.
// - Opciones: grupos que cambian el precio por pieza (SINGLE, MULTIPLE,
//   BOOLEAN o TEXT). El precio final es: precio base + aumentos elegidos.
// - Activo en catálogo: en pausa el artículo no aparece en el formulario
//   de pedidos Y no genera alertas de stock bajo (aunque su existencia
//   esté en el mínimo o en cero).
// ---------------------------------------------------------------------------

// OptionGroupType = tipo de grupo de opciones (como lo guarda el backend).
export type OptionGroupType = "SINGLE" | "MULTIPLE" | "BOOLEAN" | "TEXT";

export const OPTION_GROUP_TYPE_LABELS: Record<OptionGroupType, string> = {
  SINGLE: "Una sola opción",
  MULTIPLE: "Varias opciones",
  BOOLEAN: "Sí o no",
  TEXT: "Texto",
};

export const OPTION_GROUP_TYPES: OptionGroupType[] = [
  "SINGLE",
  "MULTIPLE",
  "BOOLEAN",
  "TEXT",
];

// ProductOption = una opción dentro de un grupo (ej. "DTF", +$60).
export interface ProductOption {
  id: string;
  label: string;
  // priceDeltaCents = aumento en centavos que se suma al precio base por pieza.
  priceDeltaCents: number;
}

// ProductOptionGroup = grupo de opciones (ej. "Técnica de impresión").
export interface ProductOptionGroup {
  id: string;
  name: string;
  type: OptionGroupType;
  required: boolean;
  options: ProductOption[];
}

// ProductVariant = una variante con su propia existencia.
// attributes = atributos de la variante (ej. { Color: 'Blanca', Talla: 'M' }).
// Las claves son los nombres de atributo que definió el artículo.
export interface ProductVariant {
  id: string;
  attributes: Record<string, string>;
  stock: number;
}

// Product = artículo del catálogo con sus relaciones (lo que devuelve
// GET /inventory/products/:id).
export interface Product {
  id: string;
  name: string;
  description?: string | null;
  sku?: string | null;
  // priceCents = precio base en centavos. Es el precio del artículo:
  // cada línea es un artículo separado (Playera Niño, Playera Hombre,
  // Playera Mujer), así que el precio base ya es el de esa línea.
  // Las variantes NO llevan precio propio: solo existencia.
  priceCents: number;
  // alertThreshold = avisar de stock bajo cuando una variante queda en
  // este número de piezas o menos. Solo aplica si el artículo está activo.
  alertThreshold: number;
  isActive: boolean;
  variants: ProductVariant[];
  optionGroups: ProductOptionGroup[];
  // Totales que calcula el backend (no se mandan al crear/editar).
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  createdAt: string;
  updatedAt: string;
}

// ProductSummary = lo que trae GET /inventory/products por fila: resumen sin
// las relaciones completas, con contadores para la lista.
export interface ProductSummary {
  id: string;
  name: string;
  sku?: string | null;
  priceCents: number;
  alertThreshold: number;
  isActive: boolean;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  variantsCount: number;
  optionGroupsCount: number;
  createdAt: string;
}

// --- Payloads de la API (centavos) -----------------------------------------

// ProductVariantInput = variante que se manda al crear/editar.
export interface ProductVariantInput {
  attributes: Record<string, string>;
  stock: number;
}

// ProductOptionInput = opción que se manda al crear/editar.
export interface ProductOptionInput {
  label: string;
  priceDeltaCents: number;
}

// ProductOptionGroupInput = grupo que se manda al crear/editar.
export interface ProductOptionGroupInput {
  name: string;
  type: OptionGroupType;
  required: boolean;
  options: ProductOptionInput[];
}

// CreateProductPayload = cuerpo de POST /inventory/products (y de PATCH con el
// árbol completo: al mandar variants/optionGroups se reemplaza el árbol
// entero en una transacción, como acordó el diseño).
// - stock: existencia general. Solo se usa cuando el artículo NO tiene
//   variantes (pieza única); con variantes, el backend calcula el
//   stock como la suma y este campo se ignora.
export interface CreateProductPayload {
  name: string;
  description?: string;
  sku?: string;
  priceCents: number;
  stock?: number;
  alertThreshold?: number;
  isActive?: boolean;
  variants?: ProductVariantInput[];
  optionGroups?: ProductOptionGroupInput[];
}

// UpdateProductPayload = cuerpo de PATCH /inventory/products/:id: el formulario
// manda el árbol completo (mismo shape que al crear), así no hay que
// distinguir qué parte cambió.
export type UpdateProductPayload = CreateProductPayload;

// ProductFilters = filtros de GET /inventory/products.
export interface ProductFilters {
  search?: string;
  isActive?: boolean;
  lowStock?: boolean;
  page?: number;
  limit?: number;
}

// --- Valores del formulario (pesos) ----------------------------------------

// ProductVariantFormValues = variante dentro del formulario.
export interface ProductVariantFormValues {
  attributes: Record<string, string>;
  stock: number;
}

// ProductOptionFormValues = opción dentro del formulario (aumento en pesos).
export interface ProductOptionFormValues {
  label: string;
  deltaPesos: number;
}

// ProductOptionGroupFormValues = grupo dentro del formulario.
export interface ProductOptionGroupFormValues {
  name: string;
  type: OptionGroupType;
  required: boolean;
  options: ProductOptionFormValues[];
}

// ProductFormValues = todo el formulario de artículo.
// - attributeNames: los nombres de atributo del artículo, libres y
//   en el orden en que el usuario los definió (['Color', 'Talla']
//   para la Playera, ['Color', 'Tamaño'] para la Taza, ['Color',
//   'Capacidad'] para el Termo, ['Material', 'Forma'] para el
//   Llavero...). El usuario agrega, renombra y quita atributos; de 0
//   a MAX_ATTRIBUTES.
// - attributeValues: los valores elegibles por atributo, en el mismo
//   orden que attributeNames (paralelos, no por clave: así renombrar
//   un atributo no pierde sus valores).
// - variants: las combinaciones generadas (cada una con su existencia).
// - stock: existencia general del artículo. Solo se usa cuando el
//   artículo NO tiene atributos (sin variantes, se vende como pieza
//   única: Impresiones, Tarjetas...); con variantes, la existencia
//   total es la suma de las variantes y este campo se ignora.
// - optionGroups: los grupos de opciones con sus aumentos.
export interface ProductFormValues {
  name: string;
  description: string;
  sku: string;
  pricePesos: number;
  alertThreshold: number;
  isActive: boolean;
  stock: number;
  attributeNames: string[];
  attributeValues: string[][];
  variants: ProductVariantFormValues[];
  optionGroups: ProductOptionGroupFormValues[];
}

// MAX_ATTRIBUTES = máximo de atributos por artículo (4 cubre Color +
// Tamaño + Material + Acabado; el backend acepta más, pero el
// formulario se vuelve inmanejable y las combinaciones explotan).
export const MAX_ATTRIBUTES = 4;

// MAX_VARIANTS = máximo de variantes por artículo (lo mismo que
// valida el backend: más de 200 combinaciones no se pueden guardar).
export const MAX_VARIANTS = 200;

// --- Helpers puros (sin React; se prueban sin DOM) -------------------------

// variantKey = clave estable de una variante: sus atributos ordenados
// por nombre ("Color=Blanca|Talla=M"). Dos variantes con los mismos
// atributos tienen la misma clave, sin importar el orden del objeto.
export const variantKey = (attributes: Record<string, string>): string =>
  Object.entries(attributes)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("|");

// variantLabel = etiqueta legible de una variante ("Blanca · M",
// "Negra · 500 ml · Mate"). Los valores van en el orden en que el
// artículo definió sus atributos (el orden de las claves del objeto),
// no alfabético: "Negra · 1 L" se lee mejor que "1 L · Negra".
export const variantLabel = (attributes: Record<string, string>): string => {
  const values = Object.values(attributes);
  return values.length ? values.join(" · ") : "Sin variantes";
};

// isLowStockVariant = ¿la variante está en stock bajo? Tiene piezas
// (más de 0) pero en el umbral o menos. La variante agotada (0) no
// cuenta como "bajo": tiene su propia etiqueta.
export const isLowStockVariant = (stock: number, threshold: number): boolean =>
  stock > 0 && stock <= threshold;

// isOutOfStockVariant = ¿la variante está agotada? Existencia en 0.
export const isOutOfStockVariant = (stock: number): boolean => stock <= 0;

// totalStockOf = existencia total: suma de las variantes.
// Acepta stock opcional (los valores observados con useWatch vienen
// como parciales: un campo vacío es undefined y cuenta como 0).
export const totalStockOf = (
  variants: readonly { stock?: number | null }[],
): number => variants.reduce((acc, v) => acc + (v.stock || 0), 0);

// lowStockCountOf = cuántas variantes están en stock bajo.
export const lowStockCountOf = (
  variants: readonly { stock?: number | null }[],
  threshold: number,
): number =>
  variants.filter((v) => isLowStockVariant(v.stock || 0, threshold)).length;

// outOfStockCountOf = cuántas variantes están agotadas.
export const outOfStockCountOf = (
  variants: readonly { stock?: number | null }[],
): number => variants.filter((v) => isOutOfStockVariant(v.stock || 0)).length;

// buildVariantCombinations = generar las combinaciones que faltan:
// producto cartesiano de los valores de TODOS los atributos definidos
// (los que tienen nombre y al menos un valor elegido). Un atributo
// (Color) genera una variante por valor; dos (Color × Tamaño) generan
// el cruce; tres (Color × Capacidad × Acabado) generan el cruce
// triple. Las combinaciones que ya existen se saltan (se compara por
// variantKey), así "Generar combinaciones" nunca duplica ni borra la
// existencia que el usuario ya escribió. Las nuevas nacen con stock 0.
export const buildVariantCombinations = (
  attributeNames: string[],
  attributeValues: string[][],
  existing: ProductVariantFormValues[],
): ProductVariantFormValues[] => {
  const active = attributeNames
    .map((name, index) => ({
      name: name.trim(),
      values: attributeValues[index] ?? [],
    }))
    .filter((attr) => attr.name !== "" && attr.values.length > 0);
  if (active.length === 0) return [];
  const existingKeys = new Set(existing.map((v) => variantKey(v.attributes)));
  let combos: Record<string, string>[] = [{}];
  for (const attr of active) {
    combos = combos.flatMap((partial) =>
      attr.values.map((value) => ({ ...partial, [attr.name]: value })),
    );
  }
  const created: ProductVariantFormValues[] = [];
  for (const attributes of combos) {
    if (!existingKeys.has(variantKey(attributes))) {
      created.push({ attributes, stock: 0 });
    }
  }
  return created;
};

// mergeDuplicateVariants = juntar variantes repetidas sumando su
// existencia: al quitar un atributo, dos variantes pueden quedar
// iguales (Blanca·M y Blanca·G sin Talla son la misma "Blanca"): se
// quedan en una sola con la existencia sumada, para no perder piezas
// ni dejar dos filas idénticas que el esquema rechazaría.
export const mergeDuplicateVariants = (
  variants: ProductVariantFormValues[],
): ProductVariantFormValues[] => {
  const byKey = new Map<string, ProductVariantFormValues>();
  for (const variant of variants) {
    const key = variantKey(variant.attributes);
    const found = byKey.get(key);
    if (found) {
      found.stock += variant.stock || 0;
    } else {
      byKey.set(key, {
        attributes: { ...variant.attributes },
        stock: variant.stock || 0,
      });
    }
  }
  return [...byKey.values()];
};

// computePriceRange = rango de precio por pieza: precio base + aumentos
// de las opciones. El mínimo suma lo obligatorio (SINGLE: la opción más
// barata; MULTIPLE: la más barata; BOOLEAN/TEXT: su aumento) y el máximo
// suma todo lo elegible (SINGLE: la más cara; MULTIPLE: todas; BOOLEAN/
// TEXT: su aumento). Los grupos no obligatorios no suman al mínimo
// (el cliente puede no elegirlos). Acepta grupos parciales (valores
// observados con useWatch): un delta vacío cuenta como 0 y un grupo
// sin tipo se salta.
export const computePriceRange = (
  basePesos: number,
  optionGroups: readonly {
    name?: string;
    type?: OptionGroupType;
    required?: boolean;
    options?: readonly { label?: string; deltaPesos?: number | null }[] | null;
  }[],
): { minPesos: number; maxPesos: number } => {
  let min = basePesos;
  let max = basePesos;
  for (const group of optionGroups) {
    if (!group.type || !group.options || group.options.length === 0) continue;
    const deltas = group.options.map((o) => o.deltaPesos || 0);
    if (group.type === "SINGLE") {
      if (group.required) min += Math.min(...deltas);
      max += Math.max(...deltas);
    } else if (group.type === "MULTIPLE") {
      if (group.required) min += Math.min(...deltas);
      max += deltas.reduce((a, b) => a + b, 0);
    } else {
      // BOOLEAN y TEXT: una sola opción con su aumento.
      if (group.required) min += Math.max(...deltas);
      max += Math.max(...deltas);
    }
  }
  return { minPesos: min, maxPesos: max };
};

// suggestedAttributeValues = valores comunes que se sugieren como chips
// según el nombre del atributo (el usuario puede agregar los suyos).
// La comparación no distingue acentos ni mayúsculas: "Tamaño",
// "tamano" y "TAMAÑO" sugieren lo mismo.
export const suggestedAttributeValues = (attributeName: string): string[] => {
  const name = attributeName
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  if (name.includes("color"))
    return ["Blanca", "Negra", "Gris", "Rosa", "Azul", "Rojo"];
  if (name.includes("talla")) return ["CH", "M", "G", "XG", "XXG"];
  if (name.includes("tama"))
    return ["11 oz", "15 oz", "Chico", "Mediano", "Grande"];
  if (name.includes("capacidad")) return ["500 ml", "750 ml", "1 L"];
  if (name.includes("material"))
    return ["Vinil", "Acrílico", "Madera", "Metal", "Plástico"];
  if (name.includes("papel"))
    return ["Couché", "Opalina", "Kraft", "Fotográfico"];
  if (name.includes("acabado")) return ["Mate", "Brillante", "Laminado"];
  if (name.includes("forma")) return ["Redondo", "Cuadrado", "Rectangular"];
  return [];
};
