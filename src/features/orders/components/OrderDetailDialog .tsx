import { Avatar, Button, Chip, Label, Modal, ProgressBar } from "@heroui/react";
import { DialogModal } from "../../../components/ui/DialogModal";
import type { Order } from "../types";
import {
  Banknote,
  Boxes,
  Briefcase,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CircleX,
  FileText,
  Hash,
  IdCardLanyard,
  Landmark,
  Layers3,
  PackageOpen,
  Palette,
  Phone,
  Printer,
  ReceiptText,
  Ruler,
  ScanSquare,
  User,
  WalletCards,
} from "lucide-react";
import {
  formatDate,
  formatDateTime,
  formatMoney,
  getInitials,
} from "../../../lib/format";
import type { ReactNode } from "react";

function SectionHeading({
  icon,
  title,
  detail,
}: {
  icon: ReactNode;
  title: string;
  detail?: string;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <span className="text-primary">{icon}</span>
        <h3 className="text-sm font-extrabold tracking-[-0.01em] text-foreground">
          {title}
        </h3>
      </div>
      {detail ? (
        <span className="text-[11px] font-semibold text-muted-foreground">
          {detail}
        </span>
      ) : null}
    </div>
  );
}

function SummaryRow({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-xs">
      <span
        className={
          emphasis ? "font-bold text-foreground" : "text-muted-foreground"
        }
      >
        {label}
      </span>
      <span
        className={
          emphasis
            ? "text-sm font-extrabold text-foreground"
            : "font-semibold text-foreground"
        }
      >
        {value}
      </span>
    </div>
  );
}

interface OrderDetailsDialogProps {
  order: Order;
  onClose: () => void;
  onShowReceipt?: () => void;
}

export function OrderDetailsDialog({
  order,
  onClose,
  onShowReceipt,
}: OrderDetailsDialogProps) {
  const depositPercent = Math.min(
    100,
    Math.round((order.depositCents / order.totalCents) * 100),
  );
  const balancePercent = Math.min(
    100,
    Math.round((order.balanceCents / order.totalCents) * 100),
  );
  return (
    <DialogModal
      isOpen={true}
      title="Detalle del pedido"
      description={`# ${order.folio}`}
      isDismissable
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="lg"
      footer={
        <div className=" w-full flex justify-between gap-3 border-t border-border bg-white! dark:bg-zinc-800! px-5 py-4 sm:px-7">
          <div className="hidden items-center gap-2 text-[11px] text-muted-foreground sm:flex">
            <FileText className="size-3.5" />
            <span>Actualizado: {formatDateTime(order.updatedAt)}</span>
          </div>
          <div className="order-no-print flex w-full items-center justify-end gap-2 sm:w-auto">
            <Button variant="outline" onPress={onClose}>
              Cerrar
            </Button>
            {/* <Button variant="primary" onPress={() => window.print()}>
              <Printer className="size-4" />
              Imprimir pedido
            </Button> */}
          </div>
        </div>
      }
    >
      <div className="flex flex-col">
        {/* Informacion del cliente */}

        <div className="border border-slate-300 bg-white dark:border-zinc-700 dark:bg-zinc-900/50 p-4 rounded-xl">
          <div className="flex">
            <User size={20} />
            <Label className="ml-4 text-zinc-400">
              Información del cliente
            </Label>
          </div>
          <div className="flex justify-between items-center">
            <div className="flex mt-2 items-center gap-3">
              <Avatar>
                <Avatar.Fallback>
                  {getInitials(order.customer?.name)}
                </Avatar.Fallback>
              </Avatar>
              <p className="text-sm font-bold text-foreground">
                {order.customer.name}
              </p>
              <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                Cliente registrado
              </p>
            </div>
            <a
              href={`tel:${order.customer.phone}`}
              className="inline-flex h-9 w-fit items-center gap-2 rounded-xl border px-3 text-xs font-bold text-primary outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring"
            >
              <Phone className="size-3.5" />
              {order.customer.phone}
            </a>
          </div>
        </div>

        {/* Seccion articulos */}
        <section>
          <div className="mb-3 flex items-center justify-between gap-3 mt-4 pl-2">
            <div className="flex items-center gap-2.5">
              <span className="text-primary">
                <Boxes size={18} />
              </span>
              <h3 className="text-sm font-extrabold tracking-[-0.01em] text-foreground">
                Articulos
              </h3>
            </div>
          </div>
          <div className="space-y-3 mt-2">
            {order.items.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-xl border bg-white dark:bg-zinc-900/50"
              >
                <div className="p-2">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl">
                        <ScanSquare size={18} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-semibold">{item.name}</h4>
                          <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent-soft-foreground">
                            {item.baseType}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Subtotal
                      </p>
                      <p className="mt-1 text-base font-extrabold tracking-tight text-foreground">
                        {formatMoney(item.subtotalCents)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-xl bg-background dark:bg-zinc-900 p-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground">
                        <Ruler size={18} /> Tamaño
                      </div>
                      <p className="mt-1.5 text-xs font-bold text-foreground">
                        {item.size}
                      </p>
                    </div>
                    <div className="rounded-xl bg-background dark:bg-zinc-900 p-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground">
                        <Palette className="size-3.5" /> Color
                      </div>
                      <p className="mt-1.5 text-xs font-bold text-foreground">
                        {item.color}
                      </p>
                    </div>
                    <div className="rounded-xl bg-background dark:bg-zinc-900 p-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground">
                        <Layers3 className="size-3.5" /> Material
                      </div>
                      <p className="mt-1.5 text-xs font-bold text-foreground">
                        {item.material}
                      </p>
                    </div>
                    <div className="rounded-xl bg-background dark:bg-zinc-900 p-3">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground">
                        <PackageOpen className="size-3.5" /> Cantidad
                      </div>
                      <p className="mt-1.5 text-xs font-bold text-foreground">
                        {item.quantity} piezas
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-border bg-secondary/45 dark:dark:bg-zinc-900 px-5 py-3 text-xs">
                  <span className="text-muted-foreground">Precio unitario</span>
                  <span className="font-bold text-foreground">
                    {formatMoney(item.unitPriceCents)}{" "}
                    <span className="font-medium text-muted-foreground">
                      / pieza
                    </span>
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Resumen de fechas y numeros*/}
      <div className="min-w-0 space-y-5 mt-2">
        <div className="mb-3 flex items-center justify-between gap-3 mt-4 pl-2">
          <div className="flex items-center gap-2.5">
            <span className="text-primary">
              <CalendarDays size={18} />
            </span>
            <h3 className="text-sm font-extrabold tracking-[-0.01em] text-foreground">
              Fechas
            </h3>
          </div>
        </div>
        <section className="rounded-2xl border border-border bg-white dark:bg-zinc-900/50 p-5 shadow-card">
          <div className="space-y-5">
            <div className="flex gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-400/50 text-emerald-600">
                <CalendarDays size={18} />
              </span>
              <div>
                <p className="text-[11px] font-medium text-muted-foreground">
                  Creación
                </p>
                <p className="mt-1 text-xs font-bold capitalize text-foreground">
                  {formatDateTime(order.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-soft-foreground">
                <CalendarCheck2 size={18} />
              </span>
              <div>
                <p className="text-[11px] font-medium text-muted-foreground">
                  Entrega estimada
                </p>
                <p className="mt-1 text-xs font-bold capitalize text-foreground">
                  {formatDate(order.expectedDeliveryDate)}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger-soft-foreground">
                <CircleX className="size-4" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-muted-foreground">
                  Entrega real
                </p>
                <p className="mt-1 text-xs font-bold text-foreground">
                  {formatDate(order.deliveredAt)}
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mb-3 flex items-center justify-between gap-3 mt-4 pl-2">
          <div className="flex items-center gap-2.5">
            <span className="text-primary">
              <Building2 size={18} />
            </span>
            <h3 className="text-sm font-extrabold tracking-[-0.01em] text-foreground">
              Datos Fiscales
            </h3>
          </div>
        </div>
        <section className="flex flex-col items-start gap-2.5 rounded-xl border border-border bg-white dark:bg-zinc-900/50 px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
          {order.needsInvoice ? (
            <>
              <div className="flex gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-soft-foreground">
                  <Briefcase size={18} />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Razón social
                  </p>
                  <p className="mt-1 text-xs font-bold capitalize text-foreground">
                    {order.billingRazonSocial}
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-soft-foreground">
                  <FileText size={18} />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    RFC
                  </p>
                  <p className="mt-1 text-xs font-bold capitalize text-foreground">
                    {order.billingRfc}
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-soft-foreground">
                  <Landmark size={18} />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Regimen fiscal
                  </p>
                  <p className="mt-1 text-xs font-bold capitalize text-foreground">
                    {order.billingRegimenFiscal}
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-soft-foreground">
                  <ReceiptText size={18} />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Uso de CFDI
                  </p>
                  <p className="mt-1 text-xs font-bold capitalize text-foreground">
                    {order.billingUsoCfdi}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <ReceiptText className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                {order.needsInvoice
                  ? "Requiere factura"
                  : "No requiere factura"}
              </span>
            </>
          )}
        </section>

        <div className="mb-3 flex items-center justify-between gap-3 mt-4 pl-2">
          <div className="flex items-center gap-2.5">
            <span className="text-primary">
              <WalletCards size={18} />
            </span>
            <h3 className="text-sm font-extrabold tracking-[-0.01em] text-foreground">
              Resumen de pago
            </h3>
          </div>
        </div>
        <section className="rounded-2xl border border-border bg-white dark:bg-zinc-900/50 p-5 shadow-card">
          <div className="space-y-3">
            <SummaryRow
              label="Subtotal"
              value={formatMoney(order.subtotalCents)}
            />
            <SummaryRow
              label="Descuento"
              value={formatMoney(order.discountCents)}
            />
            <SummaryRow label="IVA" value={formatMoney(order.ivaCents)} />
          </div>
          <div className="my-4 h-px bg-border" />
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-foreground">
                Total del pedido
              </p>
              <p className="mt-1 text-[10px] font-medium text-muted-foreground">
                MXN
              </p>
            </div>
            <p className="text-xl font-extrabold tracking-[-0.04em] text-primary">
              {formatMoney(order.totalCents)}
            </p>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-200/50 text-emerald-800 dark:bg-emerald-400/50 dark:text-emerald-200 px-3 py-2.5 text-xs font-semibold text-secondary-foreground">
            <Banknote className="size-4 text-primary" />
            Pago en efectivo
          </div>

          <div className="mt-5">
            {/* <ProgressBar
              aria-label="Progreso de pago"
              className="w-full"
              color={"success"}
              value={balancePercent}
            >
              <Label>Progreso de pago</Label>
              <ProgressBar.Output />
              <ProgressBar.Track>
                <ProgressBar.Fill />
              </ProgressBar.Track>
            </ProgressBar> */}

            <div className="mt-4 space-y-2.5">
              <SummaryRow
                label="Anticipo"
                value={formatMoney(order.depositCents)}
              />
              <SummaryRow
                label="Saldo pendiente"
                value={formatMoney(order.balanceCents)}
                emphasis
              />
            </div>
          </div>
        </section>
      </div>
    </DialogModal>
  );
}
