import type { PaymentMethod } from "./payment-types";

export type OrderStatus =
  | "PENDIENTE"
  | "EN_DISENO"
  | "CORTE_IMPRESION"
  | "ARMADO"
  | "LISTO_PARA_ENTREGA"
  | "ENTREGADO"
  | "CANCELADO";

export const ORDER_STATUSES: OrderStatus[] = [
  "PENDIENTE",
  "EN_DISENO",
  "CORTE_IMPRESION",
  "ARMADO",
  "LISTO_PARA_ENTREGA",
  "ENTREGADO",
  "CANCELADO",
];

export const KANBAN_STATUSES: OrderStatus[] = [
  "PENDIENTE",
  "EN_DISENO",
  "CORTE_IMPRESION",
  "ARMADO",
  "LISTO_PARA_ENTREGA",
];
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDIENTE: "Pendiente",
  EN_DISENO: "En diseño",
  CORTE_IMPRESION: "Corte/Impresión",
  ARMADO: "Armado",
  LISTO_PARA_ENTREGA: "Listo para entrega",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};

// Color de la columna/tarjeta en el kanban
export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  PENDIENTE:
    "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-200/10 dark:text-amber-300",
  EN_DISENO:
    "bg-violet-100 text-violet-800 border-violet-300 dark:bg-violet-200/10 dark:text-violet-300",
  CORTE_IMPRESION:
    "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-200/10 dark:text-blue-300",
  ARMADO:
    "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-200/10 dark:text-orange-300",
  LISTO_PARA_ENTREGA:
    "bg-green-100 text-green-800 border-green-300 dark:bg-green-200/10 dark:text-green-300",
  ENTREGADO:
    "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-200/10 dark:text-emerald-300",
  CANCELADO:
    "bg-slate-200 text-slate-600 border-slate-300 dark:bg-slate-200/10 dark:text-slate-300",
};

export type DiscountType = "SIN_DESCUENTO" | "PORCENTAJE" | "MONTO_FIJO";

export const DISCOUNT_TYPE_LABELS: Record<DiscountType, string> = {
  SIN_DESCUENTO: "Sin descuento",
  PORCENTAJE: "Porcentaje",
  MONTO_FIJO: "Monto fíjo",
};

export type PaymentType = "EFECTIVO" | "TRANSFERENCIA" | "CREDITO";
export const CREDIT_WEEKS_OPTIONS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
] as const;

export type DepositMethod = "EFECTIVO" | "TRANSFERENCIA" | "DEPOSITO";
export const DEPOSIT_METHOD_LABELS: Record<DepositMethod, string> = {
  EFECTIVO: "Efectivo",
  TRANSFERENCIA: "Transferencia",
  DEPOSITO: "Depósito",
};

export type CreditWeeks = (typeof CREDIT_WEEKS_OPTIONS)[number];
export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  EFECTIVO: "Efectivo",
  TRANSFERENCIA: "Transferencia / Depósito",
  CREDITO: "Crédito",
};

export type ReferenceSource =
  | "SIN_REFERENCIA"
  | "WHATSAPP"
  | "TELEGRAM"
  | "MESSENGER"
  | "EMAIL";
export const REFERENCE_SOURCE_LABELS: Record<ReferenceSource, string> = {
  SIN_REFERENCIA: "Sin referencia",
  WHATSAPP: "Por Whatsapp",
  TELEGRAM: "Por Telegram",
  MESSENGER: "Por Messenger",
  EMAIL: "Por email",
};

export type CustomerChannel =
  | "TELEGRAM"
  | "WHATSAPP"
  | "PANEL"
  | "MESSENGER"
  | "EMAIL";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  // channel?: CustomerChannel;
  createdAt?: string;
}

/** Entrada de configuración que se manda al backend (una por opción elegida). */
export interface OrderItemConfigurationEntry {
  groupId: string;
  optionId: string;
  text?: string; // Texto del cliente, solo cuando la opción es de un grupo TEXT
}
/**Extra que se manda al backend: detalle libre  + costo adicional por pieza */
export interface OrderItemExtraInput {
  detail: string;
  priceDeltaCents: number;
}
// Variante guardada en la foto del articulo
export interface OrderItemSnapshotVariant {
  id: string;
  attributes: Record<string, string>;
}
/** Grupo resuelto en la foto: qué opción se eligió y cuánto sumó por pieza. */
export interface OrderItemSnapshotGroup {
  groupId: string;
  groupName: string;
  optionId: string;
  label: string;
  priceDeltaCents: number;
  text?: string;
}
/**Extra guardado en la foto del artículo. */
export interface OrderItemSnapshotExtra {
  detail: string;
  priceDeltaCents: number;
}
/** OrderItemSnapshot - foto guardada de la configuracion del articulo */
export interface OrderItemSnapshot {
  variant: OrderItemSnapshotVariant | null;
  groups: OrderItemSnapshotGroup[];
  extras: OrderItemSnapshotExtra[];
}

export interface OrderItem {
  id: string;
  position: number;
  name: string;
  baseType?: string;
  description?: string | null;
  quantity: number;
  size?: string | null;
  material?: string | null;
  color?: string | null;
  productId?: string | null;
  variantId?: string | null;
  configuration?: OrderItemSnapshot | null;
  variantLabel?: string | null;
  unitPriceCents: number;
  subtotalCents: number;
}

export interface Order {
  id: string;
  folio: string;
  customer: Customer;
  customerId?: string;
  status: OrderStatus;
  subtotalCents: number;
  discountType: DiscountType;
  discountCents: number;
  discountPercent?: number;
  ivaCents: number;
  totalCents: number;
  depositCents: number;
  balanceCents: number;
  paymentType: PaymentType;
  depositMethod?: DepositMethod | null;
  needsInvoice: boolean;
  billingRazonSocial?: string | null;
  billingRfc?: string | null;
  billingRegimenFiscal?: string | null;
  billingUsoCfdi?: string | null;
  referenceSource: ReferenceSource;
  expectedDeliveryDate?: string | null;
  deliveredAt?: string | null;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
  cashSessionMissing?: boolean;
  stockShortages?: StockShortage[];
  transferReference?: string | null;
  depositBankAccountLabel?: string | null;
}

/** getItemSnapshot = foto de la configuración de un artículo, si la
 *  tiene. Lee `configuration`, el nombre que devuelve el backend. */
export const getItemSnapshot = (item: OrderItem): OrderItemSnapshot | null => {
  const raw = item.configuration;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return {
      variant: raw.variant ?? null,
      groups: raw.groups ?? [],
      extras: raw.extras ?? [],
    };
  }
  return null;
};

/** variantLabelOf - etiqueta legible de la variante guardada */
export const variantLabelOf = (
  variant: OrderItemSnapshotVariant | null,
): string => {
  if (!variant) return "";
  const values = Object.values(variant.attributes ?? {});
  return values.length ? values.join(" · ") : "Sin variantes";
};

export interface CreateOrderItemInput {
  baseType: string;
  name: string;
  description?: string;
  quantity: number;
  size?: string;
  material?: string;
  color?: string;
  productId?: string;
  variantId?: string;
  configuration?: OrderItemConfigurationEntry[];
  extras?: OrderItemExtraInput[];
  unitPriceCents?: number;
}

export interface CreateOrderCustomerInput {
  name: string;
  phone: string;
  channel: "PANEL";
}

export interface CreateOrderInput {
  customerId?: string;
  // name: string;
  // phone: string;
  // customerName: string;
  // customerPhone: string;
  customer?: CreateOrderCustomerInput;
  expectedDeliveryDate?: string;
  referenceSource: ReferenceSource;
  paymentType: PaymentType;
  creditWeeks?: number;
  depositCents: number;
  depositMethod?: DepositMethod;
  depositBankAccountId?: string;
  discountType: DiscountType;
  discountCents: number;
  discountPercent?: number;
  needsInvoice: boolean;
  billingRazonSocial?: string;
  billingRfc?: string;
  billingRegimenFiscal?: string;
  billingUsoCfdi?: string;
  items: CreateOrderItemInput[];
}

/**
 * UpdateOrderInput = datos para editar un pedido (PATCH /orders/:id).
 * Los artículos reemplazan por completo a los anteriores (1-20, misma
 * forma que en creación). El descuento se manda como tipo + porcentaje
 * (PORCENTAJE) o como monto en centavos (MONTO_FIJO). El cliente, el tipo
 * de pago, el anticipo y los datos de facturación NO se editan aquí.
 */
export interface UpdateOrderInput {
  items: CreateOrderItemInput[];
  discountType?: DiscountType;
  discountPercent?: number;
  discountCents?: number;
  notes?: string;
  expectedDeliveryDate?: string;
  needsInvoice?: boolean;
  billingRazonSocial?: string | null;
  billingRfc?: string | null;
  billingRegimenFiscal?: string | null;
  billingUsoCfdi?: string | null;
}

/** Estatus en los que un pedido todavía se puede editar (contrato backend). */
export const EDITABLE_ORDER_STATUSES: OrderStatus[] = [
  "PENDIENTE",
  "EN_DISENO",
  "CORTE_IMPRESION",
  "ARMADO",
];

/** isEditableOrderStatus = ¿estatus editable?: el pedido aún no está listo/entregado/cancelado. */
export const isEditableOrderStatus = (status: OrderStatus): boolean =>
  EDITABLE_ORDER_STATUSES.includes(status);

/**
 * canEditOrder = ¿puede editar pedidos?: el estatus debe ser editable Y el
 * rol debe ser ADMIN o MANAGER (permiso `orders:update` del backend).
 * Nota: el `User` de este template solo trae rol 'admin' | 'user', así que
 * hoy solo 'admin' pasa el filtro; 'manager' se acepta por si el backend
 * llega a devolverlo, y el backend sigue siendo quien hace cumplir el
 * permiso de verdad (un 403 del servidor se muestra con toast).
 */
export const canEditOrder = (
  role: string | null | undefined,
  status: OrderStatus,
): boolean => {
  const normalized = role?.trim().toLowerCase();
  return (
    isEditableOrderStatus(status) &&
    (normalized === "admin" || normalized === "manager")
  );
};

export interface OrderReceipt {
  receiptText: string;
  whatsappUrl: string;
  printableHtml: string;
}

export interface OrdersFilters {
  status?: string;
  search?: string;
  sortBy?: "name" | "createdAt" | "status" | "folio";
  sortOrder?: "ASC" | "DESC";
  customerId?: string;
  page?: number;
  limit?: number;
}

export interface HistoryFilters {
  from?: string;
  to?: string;
  status?: string;
  customerId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface RankingItem {
  name: string;
  quantity: number;
  ordersCount: number;
  subtotalCents: number;
}

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDIENTE: [
    "EN_DISENO",
    "CORTE_IMPRESION",
    "ARMADO",
    "LISTO_PARA_ENTREGA",
    "ENTREGADO",
    "CANCELADO",
  ],
  EN_DISENO: [
    "PENDIENTE",
    "CORTE_IMPRESION",
    "ARMADO",
    "LISTO_PARA_ENTREGA",
    "ENTREGADO",
    "CANCELADO",
  ],
  CORTE_IMPRESION: [
    "PENDIENTE",
    "EN_DISENO",
    "ARMADO",
    "LISTO_PARA_ENTREGA",
    "ENTREGADO",
    "CANCELADO",
  ],
  ARMADO: [
    "PENDIENTE",
    "EN_DISENO",
    "CORTE_IMPRESION",
    "LISTO_PARA_ENTREGA",
    "ENTREGADO",
    "CANCELADO",
  ],
  LISTO_PARA_ENTREGA: [
    "PENDIENTE",
    "EN_DISENO",
    "CORTE_IMPRESION",
    "ARMADO",
    "ENTREGADO",
    "CANCELADO",
  ],
  ENTREGADO: [],
  CANCELADO: [],
};

/** isValidOrderMove = ¿se puede mover el pedido de `from` a `to`? */
export const isValidOrderMove = (from: OrderStatus, to: OrderStatus): boolean =>
  ALLOWED_ORDER_TRANSITIONS[from].includes(to);

/** getValidDropStatuses = columnas del Kanban a las que se puede soltar
 *  un pedido en este estatus (solo las visibles en el tablero). Una orden
 *  en LISTO_PARA_ENTREGA no tiene columna destino: se entrega con el
 *  botón Entregar, no arrastrando. */
export const getValidDropStatuses = (from: OrderStatus): OrderStatus[] =>
  ALLOWED_ORDER_TRANSITIONS[from].filter((s) => KANBAN_STATUSES.includes(s));

export interface RankingItem {
  name: string;
  quantity: number;
  ordersCount: number;
  subtotalCents: number;
}

/**
 * StockShortage = faltante de stock de un artículo al crear/editar un
 * pedido. El pedido SÍ se guarda (reserva parcial); la respuesta trae
 * `stockShortages` solo cuando hay faltantes, igual que
 * `cashSessionMissing` solo viene cuando falta la caja.
 */
export interface StockShortage {
  productId: string; // artículo del catálogo que falta
  variantId: string | null; // variante que falta (null si no hay variantes)
  productName: string; // nombre del artículo
  variantLabel: string | null; // etiqueta de la variante (null si no hay)
  missingQuantity: number; // cuántas piezas faltan
}

export interface UpdateOrderStatusInput {
  id: string;
  status: OrderStatus;
  collectBalance?: boolean;
  collectMethod?: PaymentMethod;
  collectBankAccountId?: string;
  transferReference?: string;
}

// BillingMissingField = dato fiscal faltante: nombre del campo billing*
// que falta cuando needsInvoice (misma clave que devuelve el backend en
// PublicOrder.billingMissingFields).
export type BillingMissingField =
  | "billingRazonSocial"
  | "billingRfc"
  | "billingRegimenFiscal"
  | "billingUsoCfdi";

// BILLING_FIELD_LABELS = etiquetas de los datos fiscales, en el orden en
// que se piden en el formulario (y en que se listan los faltantes).
export const BILLING_FIELD_LABELS: Record<BillingMissingField, string> = {
  billingRazonSocial: "Razón social",
  billingRfc: "RFC",
  billingRegimenFiscal: "Régimen fiscal",
  billingUsoCfdi: "Uso de CFDI",
};

// BILLING_FIELDS = campos fiscales en orden de captura.
export const BILLING_FIELDS = Object.keys(
  BILLING_FIELD_LABELS,
) as BillingMissingField[];

// BillingValuesLike = forma mínima con datos fiscales: la cumplen los
// valores del formulario (crear/editar) y la orden de la API (Order).
export interface BillingValuesLike {
  needsInvoice: boolean;
  billingRazonSocial?: string | null;
  billingRfc?: string | null;
  billingRegimenFiscal?: string | null;
  billingUsoCfdi?: string | null;
  billingPostalCode?: string | null;
  billingEmail?: string | null;
  // billingMissingFields = faltantes según el backend (solo en Order).
  billingMissingFields?: BillingMissingField[];
}

// billingMissingFieldsOf = datosFiscalesFaltantes: los billing* vacíos
// cuando se requiere factura; [] si no se factura (sin factura no
// "falta" nada). Si la orden ya trae billingMissingFields del backend,
// esa lista manda (es la fuente de verdad); sin ella (formulario o
// backend viejo) se deduce de los valores.
export const billingMissingFieldsOf = (
  values: BillingValuesLike,
): BillingMissingField[] => {
  if (!values.needsInvoice) return [];
  if (values.billingMissingFields) return values.billingMissingFields;
  return BILLING_FIELDS.filter((field) => !values[field]?.trim());
};

// billingMissingLabels = etiquetasDeFaltantes: "RFC, Código postal"
// para el aviso ("Faltan datos fiscales: ...").
export const billingMissingLabels = (fields: BillingMissingField[]): string =>
  fields.map((field) => BILLING_FIELD_LABELS[field]).join(", ");
