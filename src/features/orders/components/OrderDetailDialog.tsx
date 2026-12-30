// ---------------------------------------------------------------------------
// OrderDetailDialog = Diálogo del Detalle de la Orden (HeroUI v3.2.8)
// Muestra la orden completa en un modal (NO navega a otra página) con un
// sistema de iconos consistente para leerla de un vistazo:
// - Icono de 18px en cuadrito suave de 34px, color por tema: cliente en
//   cyan, dinero en verde, artículos en rosa, historial en violeta,
//   entrega en ámbar y devoluciones en rojo.
// - Estatus como línea de pasos con icono (el actual relleno en rosa).
// - Saldo destacado en banda ámbar (verde cuando ya está pagado).
// - Artículos sin tabla: renglón con icono genérico, chips de variante,
//   opciones y extras, y precio a la derecha.
// No cambia el estatus desde el tablero (eso se hace desde el Kanban,
// la tarjeta con "Mover" o el botón "Entregar orden"). Sí concentra el
// dinero de la orden: historial (anticipo, abonos y devoluciones),
// botón "Registrar abono" (solo sin crédito, no cancelada y con saldo)
// y "Cancelar orden" (con devolución si hay dinero pagado).
// "Ver recibo" y "Editar" los decide el padre (onShowReceipt / onEdit);
// "Entendido" cierra el diálogo.
// ---------------------------------------------------------------------------

import { useState, type ReactNode } from "react";
import { Button, Card, Chip } from "@heroui/react";
import {
  Ban,
  Banknote,
  CalendarDays,
  CircleCheck,
  ClipboardList,
  Coins,
  FileText,
  HandCoins,
  Landmark,
  Layers,
  MessageCircle,
  MessageSquare,
  Package,
  PackageCheck,
  Pencil,
  Receipt,
  Scissors,
  Truck,
  Undo2,
  User,
  type LucideIcon,
} from "lucide-react";
import { formatDate, formatDateTime, formatMoney } from "../../../lib/format";
import { CancelOrderDialog } from "./CancelOrderDialog";
import { RegisterPaymentDialog } from "./RegisterPaymentDialog";
import {
  getItemSnapshot,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  PAYMENT_TYPE_LABELS,
  REFERENCE_SOURCE_LABELS,
  variantLabelOf,
  type Order,
  type OrderStatus,
} from "../types";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "../payment-types";
import { useOrderPayments } from "../queries";
import { DialogModal } from "../../../components/ui/DialogModal";

// IconTone = tono de icono: color del cuadrito suave según el tema del dato.
type IconTone =
  | "cyan"
  | "pink"
  | "amber"
  | "green"
  | "violet"
  | "red"
  | "slate";

const ICON_TONE_CLASSES: Record<IconTone, string> = {
  cyan: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  pink: "bg-[#FF2E7E]/10 text-[#FF2E7E]",
  amber: "bg-amber-400/15 text-amber-600 dark:text-amber-400",
  green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  violet: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  red: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  slate: "bg-slate-500/10 text-slate-500 dark:text-slate-400",
};

// IconBadge = insignia de icono: cuadrito suave de 34px con icono de 18px.
// Es la pieza visual que se repite en todo el diálogo (medida y color fijos).
const IconBadge = ({
  icon: Icon,
  tone,
  size = "md",
}: {
  icon: LucideIcon;
  tone: IconTone;
  size?: "sm" | "md" | "lg";
}) => {
  const boxClass =
    size === "sm"
      ? "h-[26px] w-[26px] rounded-lg"
      : size === "lg"
        ? "h-10 w-10 rounded-xl"
        : "h-[34px] w-[34px] rounded-[10px]";
  const iconSize = size === "sm" ? 15 : size === "lg" ? 21 : 18;
  return (
    <span
      className={`grid flex-none place-items-center ${boxClass} ${ICON_TONE_CLASSES[tone]}`}
    >
      <Icon size={iconSize} />
    </span>
  );
};

// SectionTitle = título de sección: icono chico + texto en mayúsculas.
const SectionTitle = ({
  icon,
  tone,
  children,
}: {
  icon: LucideIcon;
  tone: IconTone;
  children: ReactNode;
}) => (
  <p className="mb-2.5 flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-wide">
    <IconBadge icon={icon} tone={tone} size="sm" />
    {children}
  </p>
);

// InfoRow = renglón de dato: icono + etiqueta pequeña + valor (+ extra a la derecha).
const InfoRow = ({
  icon,
  tone,
  label,
  value,
  right,
}: {
  icon: LucideIcon;
  tone: IconTone;
  label: string;
  value: ReactNode;
  right?: ReactNode;
}) => (
  <div className="flex items-center gap-2.5">
    <IconBadge icon={icon} tone={tone} />
    <span className="min-w-0">
      <span className="block text-[12px] text-zinc-800 dark:text-slate-400">
        {label}
      </span>
      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
        {value}
      </span>
    </span>
    {right}
  </div>
);

// STATUS_ICONS = icono de cada paso del estatus en la línea de progreso.
const STATUS_ICONS: Partial<Record<OrderStatus, LucideIcon>> = {
  PENDIENTE: ClipboardList,
  EN_DISENO: Pencil,
  CORTE_IMPRESION: Scissors,
  ARMADO: Layers,
  LISTO_PARA_ENTREGA: PackageCheck,
  ENTREGADO: Truck,
};

// StatusStepper = línea de pasos del estatus: alcanzados en rosa suave,
// el actual relleno en rosa, los que faltan en gris. Una orden cancelada
// no muestra pasos: muestra la banda roja de cancelada.
const StatusStepper = ({ status }: { status: OrderStatus }) => {
  if (status === "CANCELADO") {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 font-semibold text-rose-600 dark:text-rose-400">
        <Ban size={18} />
        Orden cancelada
      </div>
    );
  }
  const steps = ORDER_STATUSES.filter((s) => s !== "CANCELADO");
  const reachedIdx = steps.indexOf(status);
  return (
    <div className="flex items-start px-1 pt-1">
      {steps.map((s, i) => {
        const Icon = STATUS_ICONS[s] ?? ClipboardList;
        const done = i < reachedIdx;
        const now = i === reachedIdx;
        return (
          <div key={s} className="relative flex-1 text-center">
            {i > 0 && (
              <span
                className={`absolute left-[-50%] top-[17px] h-0.5 w-full ${
                  done || now
                    ? "bg-[#FF2E7E]"
                    : "bg-slate-200 dark:bg-slate-700"
                }`}
              />
            )}
            <span
              className={`relative z-10 mx-auto grid h-[34px] w-[34px] place-items-center rounded-full border-2 ${
                now
                  ? "border-[#FF2E7E] bg-[#FF2E7E] text-white shadow-[0_4px_14px_rgba(255,46,126,0.4)]"
                  : done
                    ? "border-[#FF2E7E]/45 bg-[#FF2E7E] text-slate-200"
                    : "border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-700 dark:bg-slate-800"
              }`}
            >
              <Icon size={17} />
            </span>
            <span
              className={`mt-1.5 block text-[10.5px] leading-tight ${
                now ? "font-bold" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {ORDER_STATUS_LABELS[s]}
            </span>
          </div>
        );
      })}
    </div>
  );
};

// methodIcon = icono según método de pago: billete en efectivo, banco en
// transferencia/depósito. La devolución usa flecha de regreso en rojo.
const methodIcon = (
  method: PaymentMethod | null,
): { icon: LucideIcon; tone: IconTone } =>
  method === "EFECTIVO"
    ? { icon: Banknote, tone: "green" }
    : method === "TRANSFERENCIA" || method === "DEPOSITO"
      ? { icon: Landmark, tone: "cyan" }
      : { icon: Coins, tone: "amber" };

// whatsappHref = enlace de WhatsApp: solo dígitos, con 52 si son 10.
const whatsappHref = (phone: string): string => {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits.length === 10 ? `52${digits}` : digits}`;
};

interface OrderDetailDialogProps {
  // order = orden a mostrar (ya cargada por la lista).
  order: Order;
  // onClose = alCerrar: cierra el diálogo (botón "Entendido", X, backdrop o Esc).
  onClose: () => void;
  // onShowReceipt = alVerRecibo: cambia al diálogo del recibo de esta orden.
  onShowReceipt?: () => void;
  // onEdit = alEditar: abre la edición de esta orden (solo en estatus editables).
  onEdit?: () => void;
}

export const OrderDetailDialog = ({
  order: initialOrder,
  onClose,
  onShowReceipt,
  onEdit,
}: OrderDetailDialogProps) => {
  // updatedOrder = orden tras registrar un abono: el padre pasa la orden
  // de la lista (puede venir con el saldo viejo), así que el detalle
  // muestra la versión que devuelve el abono hasta que la lista refresque.
  const [updatedOrder, setUpdatedOrder] = useState<Order | null>(null);
  const order =
    updatedOrder?.id === initialOrder.id ? updatedOrder : initialOrder;
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  // Historial de dinero: abonos, abonos a crédito y devoluciones
  // (recientes primero). El `?? []` también cubre un backend viejo
  // que aún no mande creditPayments.
  const history = useOrderPayments(order.id);
  const payments = history.data?.payments ?? [];
  const creditPayments = history.data?.creditPayments ?? [];
  const refunds = history.data?.refunds ?? [];
  // paymentsTotalCents = total de la fila "Abonos" en Montos: abonos a
  // la orden + abonos a crédito. Decisión: se suman ambos porque los
  // dos bajan el saldo (en crédito el saldo solo baja con abonos a
  // crédito; sin sumarlos, Total ≠ Anticipo + Abonos + Saldo). El
  // anticipo NO entra aquí: tiene su propia fila, así no hay doble
  // conteo. Cuadra: Total = Anticipo + Abonos + Saldo (sin devolución).
  const paymentsTotalCents =
    payments.reduce((acc, p) => acc + p.amountCents, 0) +
    creditPayments.reduce((acc, p) => acc + p.amountCents, 0);

  // canRegisterPayment = ¿se puede abonar? Solo sin crédito (en crédito
  // se abona desde el detalle del crédito), no cancelada y con saldo.
  const canRegisterPayment =
    order.status !== "CANCELADO" &&
    order.paymentType !== "CREDITO" &&
    order.balanceCents > 0;
  // canCancel = ¿se puede cancelar? Solo órdenes activas: una entregada
  // o ya cancelada no se cancela.
  const canCancel =
    order.status !== "CANCELADO" && order.status !== "ENTREGADO";
  // canEdit = ¿se puede editar? Solo en los estatus editables del taller.
  const canEdit =
    !!onEdit &&
    (order.status === "PENDIENTE" ||
      order.status === "EN_DISENO" ||
      order.status === "CORTE_IMPRESION" ||
      order.status === "ARMADO");

  // depositMethod = método del anticipo: el guardado; en órdenes viejas se
  // infiere del tipo de pago (en crédito viejo no se sabe y no se inventa).
  const depositMethod: PaymentMethod | null =
    order.depositMethod ??
    (order.paymentType === "EFECTIVO"
      ? "EFECTIVO"
      : order.paymentType === "TRANSFERENCIA"
        ? "TRANSFERENCIA"
        : null);

  // historyEntries = historial completo en una sola lista por fecha
  // (reciente primero): anticipo, abonos, abonos a crédito y
  // devoluciones mezclados. Las claves llevan prefijo por clase: un
  // abono a crédito y un abono a la orden podrían traer el mismo id.
  const historyEntries = [
    ...(order.depositCents > 0
      ? [
          {
            key: "deposit",
            kind: "deposit" as const,
            title: `Anticipo${depositMethod ? ` · ${PAYMENT_METHOD_LABELS[depositMethod]}` : ""}`,
            method: depositMethod,
            amountCents: order.depositCents,
            createdAt: order.createdAt,
            detail: null as string | null,
          },
        ]
      : []),
    ...payments.map((payment) => ({
      key: `payment-${payment.id}`,
      kind: "payment" as const,
      title: `Abono · ${PAYMENT_METHOD_LABELS[payment.method]}${payment.bankAccountLabel ? ` · ${payment.bankAccountLabel}` : ""}`,
      method: payment.method as PaymentMethod | null,
      amountCents: payment.amountCents,
      createdAt: payment.createdAt,
      detail: payment.reference ? `Ref. ${payment.reference}` : null,
    })),
    // Abono a crédito: mismo icono por método y monto con + que un
    // abono a la orden; el título dice "a crédito" para distinguir de
    // dónde salió (se registró desde el detalle del crédito).
    ...creditPayments.map((creditPayment) => ({
      key: `credit-payment-${creditPayment.id}`,
      kind: "creditPayment" as const,
      title: `Abono a crédito · ${PAYMENT_METHOD_LABELS[creditPayment.method]}${creditPayment.bankAccountLabel ? ` · ${creditPayment.bankAccountLabel}` : ""}`,
      method: creditPayment.method as PaymentMethod | null,
      amountCents: creditPayment.amountCents,
      // Fecha del pago (paidAt); createdAt de respaldo si no viene.
      createdAt: creditPayment.paidAt ?? creditPayment.createdAt,
      detail: null as string | null,
    })),
    ...refunds.map((refund) => ({
      key: `refund-${refund.id}`,
      kind: "refund" as const,
      title: `Devolución · ${PAYMENT_METHOD_LABELS[refund.method]}${refund.bankAccountLabel ? ` · ${refund.bankAccountLabel}` : ""}`,
      method: refund.method as PaymentMethod | null,
      amountCents: refund.amountCents,
      createdAt: refund.createdAt,
      detail: refund.reference ? `Ref. ${refund.reference}` : null,
    })),
  ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const isPaidOff = order.balanceCents === 0 && order.status !== "CANCELADO";

  return (
    <>
      <DialogModal
        isOpen
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        title={`Orden ${order.folio}`}
        description={`Registrada el ${formatDateTime(order.createdAt)}${order.deliveredAt ? ` • Entregada el ${formatDateTime(order.deliveredAt)}` : ""}`}
        size="lg"
        maxWidthClass="max-w-4xl!"
        footer={
          <div className="flex flex-wrap gap-2">
            {canRegisterPayment && (
              <Button
                variant="primary"
                onPress={() => setShowPaymentDialog(true)}
              >
                <HandCoins size={16} /> Registrar abono
              </Button>
            )}
            {onShowReceipt && (
              <Button variant="secondary" onPress={onShowReceipt}>
                <Receipt size={16} /> Ver recibo
              </Button>
            )}
            {canEdit && (
              <Button variant="secondary" onPress={onEdit}>
                <Pencil size={16} /> Editar
              </Button>
            )}
            <Button variant="secondary" onPress={onClose}>
              Entendido
            </Button>
            {canCancel && (
              <Button
                variant="danger-soft"
                className="ml-auto"
                onPress={() => setShowCancelDialog(true)}
              >
                <Ban size={16} /> Cancelar orden
              </Button>
            )}
          </div>
        }
      >
        <div className="flex flex-col gap-4 text-sm">
          {/* Estatus como línea de pasos con icono. */}
          <StatusStepper status={order.status} />

          <div className="grid gap-4 md:grid-cols-2">
            {/* Cliente (solo lectura: aquí NO se editan sus datos). */}
            <div className="border rounded-xl dark:bg-zinc-900 text-zinc-800 dark:text-slate-200 bg-white dark:border-zinc-800">
              <Card.Header className="px-6 pt-5">
                <SectionTitle icon={User} tone="cyan">
                  Cliente
                </SectionTitle>
              </Card.Header>
              <Card.Content className="flex flex-col gap-2.5 px-6 pb-6">
                <InfoRow
                  icon={User}
                  tone="cyan"
                  label="Nombre"
                  value={order.customer?.name}
                />
                {order.customer?.phone && (
                  <InfoRow
                    icon={MessageCircle}
                    tone="green"
                    label="Teléfono"
                    value={order.customer.phone}
                    right={
                      <a
                        href={whatsappHref(order.customer.phone)}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-auto inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11.5px] font-bold text-emerald-600 dark:text-emerald-400"
                      >
                        <MessageCircle size={13} /> WhatsApp
                      </a>
                    }
                  />
                )}
                <InfoRow
                  icon={CalendarDays}
                  tone="amber"
                  label="Entrega prevista"
                  value={formatDate(order.expectedDeliveryDate)}
                />
                <InfoRow
                  icon={ClipboardList}
                  tone="violet"
                  label="Referencia"
                  value={REFERENCE_SOURCE_LABELS[order.referenceSource]}
                />
              </Card.Content>
            </div>

            {/* Montos, con el saldo destacado. */}
            <div className="border rounded-xl dark:bg-zinc-900 text-zinc-800 dark:text-slate-200 bg-white dark:border-zinc-800">
              <Card.Header className="px-6 pt-5">
                <SectionTitle icon={Banknote} tone="green">
                  Montos · {PAYMENT_TYPE_LABELS[order.paymentType]}
                </SectionTitle>
              </Card.Header>
              <Card.Content className="px-6 pb-6">
                <div className="flex justify-between py-0.5 text-zinc-700 dark:text-slate-400">
                  <span>Subtotal</span>
                  <span className="font-semibold text-inherit">
                    {formatMoney(order.subtotalCents)}
                  </span>
                </div>
                <div className="flex justify-between py-0.5 text-zinc-700 dark:text-slate-400">
                  <span>Descuento</span>
                  <span className="font-semibold">
                    − {formatMoney(order.discountCents)}
                  </span>
                </div>
                <div className="flex justify-between py-0.5 text-zinc-700 dark:text-slate-400">
                  <span>IVA</span>
                  <span className="font-semibold">
                    {formatMoney(order.ivaCents)}
                  </span>
                </div>
                <div className="flex justify-between py-0.5 text-[15px] font-bold">
                  <span>Total</span>
                  <span>{formatMoney(order.totalCents)}</span>
                </div>
                <div className="flex justify-between py-0.5 text-zinc-700 dark:text-slate-400">
                  <span>Anticipo</span>
                  <span className="font-semibold">
                    {formatMoney(order.depositCents)}
                  </span>
                </div>
                {paymentsTotalCents > 0 && (
                  <div className="flex justify-between py-0.5 text-zinc-700 dark:text-slate-400">
                    <span>Abonos</span>
                    <span className="font-semibold">
                      {formatMoney(paymentsTotalCents)}
                    </span>
                  </div>
                )}
                {/* Banda del saldo: ámbar si falta por cobrar, verde si ya se pagó. */}
                <div
                  className={`mt-2.5 flex items-center justify-between rounded-xl border px-3 py-2.5 ${
                    isPaidOff
                      ? "border-emerald-500/45 bg-emerald-500/10"
                      : "border-amber-400/50 bg-amber-400/15"
                  }`}
                >
                  <span>
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-zinc-700 dark:text-slate-400">
                      {order.status === "CANCELADO"
                        ? "Saldo al cancelar"
                        : isPaidOff
                          ? "Pagado por completo"
                          : "Saldo por cobrar"}
                    </span>
                    <span className="text-xl font-extrabold">
                      {formatMoney(order.balanceCents)}
                    </span>
                  </span>
                  <IconBadge
                    icon={isPaidOff ? CircleCheck : Coins}
                    tone={isPaidOff ? "green" : "amber"}
                  />
                </div>
                {order.transferReference && (
                  <p className="mt-2.5 text-zinc-700 dark:text-slate-400">
                    Referencia de transferencia: {order.transferReference}
                  </p>
                )}
                {order.needsInvoice && (
                  <div className="mt-2.5 flex gap-2.5 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800">
                    <IconBadge icon={FileText} tone="violet" size="sm" />
                    <div>
                      <p className="font-semibold">Datos de facturación</p>
                      <p>{order.billingRazonSocial}</p>
                      <p>RFC: {order.billingRfc}</p>
                      <p>{order.billingRegimenFiscal}</p>
                      <p>Uso CFDI: {order.billingUsoCfdi}</p>
                    </div>
                  </div>
                )}
              </Card.Content>
            </div>
          </div>

          {/* Artículos: renglones con icono genérico y chips, sin tabla. */}
          <div className="border rounded-xl dark:bg-zinc-900 text-zinc-700 dark:text-slate-200 bg-white dark:border-zinc-800">
            <Card.Header className="px-6 pt-5">
              <SectionTitle icon={Package} tone="pink">
                Artículos
              </SectionTitle>
            </Card.Header>
            <Card.Content className="px-6 pb-6">
              {order.items.map((it) => {
                // Foto de la configuración (solo artículos de catálogo).
                const snapshot = getItemSnapshot(it);
                const chips: string[] = [
                  ...(snapshot?.variant
                    ? [`Variante ${variantLabelOf(snapshot.variant)}`]
                    : []),
                  ...(snapshot?.groups.map(
                    (g) =>
                      `${g.groupName}: ${g.label}${g.text ? ` (“${g.text}”)` : ""}${g.priceDeltaCents > 0 ? ` (+${formatMoney(g.priceDeltaCents)})` : ""}`,
                  ) ?? []),
                  ...(snapshot?.extras.map(
                    (e) =>
                      `Extra: ${e.detail} (+${formatMoney(e.priceDeltaCents)})`,
                  ) ?? []),
                  ...(it.material ? [`Material ${it.material}`] : []),
                  ...(it.size ? [`Medidas ${it.size}`] : []),
                  ...(it.color ? [`Color ${it.color}`] : []),
                ];
                return (
                  <div
                    key={it.id}
                    className="flex gap-3 border-b border-slate-100 py-2.5 last:border-0 last:pb-0 dark:border-slate-800"
                  >
                    <IconBadge icon={Package} tone="pink" size="lg" />
                    <div className="min-w-0">
                      <p className="font-bold">
                        {it.name}{" "}
                        <span className="font-semibold text-slate-500 dark:text-slate-400">
                          × {it.quantity}
                        </span>
                      </p>
                      {it.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {[it.description].filter(Boolean).join(" • ")}
                        </p>
                      )}
                      {chips.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {chips.map((chip) => (
                            <Chip key={chip} size="sm" variant="soft">
                              {chip}
                            </Chip>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="ml-auto whitespace-nowrap text-right">
                      <p className="font-bold">
                        {formatMoney(it.subtotalCents)}
                      </p>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                        {formatMoney(it.unitPriceCents)} c/u
                      </p>
                    </div>
                  </div>
                );
              })}
            </Card.Content>
          </div>

          {/* Historial de dinero: anticipo, abonos, abonos a crédito y devoluciones. */}
          <div className="border rounded-xl dark:bg-zinc-900 text-zinc-700 dark:text-slate-200 bg-white dark:border-zinc-800">
            <Card.Header className="px-6 pt-5">
              <SectionTitle icon={Receipt} tone="violet">
                Historial de pagos
              </SectionTitle>
            </Card.Header>
            <Card.Content className="px-6 pb-6">
              {history.isLoading && (
                <p className="text-zinc-500 dark:text-slate-400">
                  Cargando historial…
                </p>
              )}
              {history.isError && (
                <p className="text-red-600 dark:text-red-400">
                  No se pudo cargar el historial de pagos.
                </p>
              )}
              {!history.isLoading &&
                !history.isError &&
                historyEntries.length === 0 && (
                  <p className="text-zinc-500 dark:text-slate-400">
                    Sin anticipo, abonos ni devoluciones todavía.
                  </p>
                )}
              {historyEntries.map((entry) => {
                const { icon, tone } =
                  entry.kind === "refund"
                    ? { icon: Undo2, tone: "red" as IconTone }
                    : methodIcon(entry.method);
                return (
                  <div
                    key={entry.key}
                    className="flex items-center gap-2.5 border-b border-slate-100! py-2 last:border-0 last:pb-0 dark:border-zinc-800!"
                  >
                    <IconBadge icon={icon} tone={tone} />
                    <span className="min-w-0">
                      <span className="block font-semibold">{entry.title}</span>
                      <span className="block text-[11.5px] text-zinc-700 dark:text-slate-400">
                        {formatDateTime(entry.createdAt)}
                        {entry.detail ? ` • ${entry.detail}` : ""}
                      </span>
                    </span>
                    <span
                      className={`ml-auto whitespace-nowrap font-extrabold ${
                        entry.kind === "refund"
                          ? "text-red-600 dark:text-red-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {entry.kind === "refund" ? "− " : "+ "}
                      {formatMoney(entry.amountCents)}
                    </span>
                  </div>
                );
              })}
            </Card.Content>
          </div>
        </div>
      </DialogModal>

      {/* Abono: diálogo encima del detalle; al guardar, el detalle muestra
          el nuevo saldo y el historial se refresca por invalidación. */}
      {showPaymentDialog && (
        <RegisterPaymentDialog
          order={order}
          onClose={() => setShowPaymentDialog(false)}
          onSuccess={(updated) => setUpdatedOrder(updated)}
        />
      )}

      {/* Cancelación: al cancelar se cierra también el detalle. */}
      {showCancelDialog && (
        <CancelOrderDialog
          order={order}
          onClose={() => setShowCancelDialog(false)}
          onSuccess={() => onClose()}
        />
      )}
    </>
  );
};
