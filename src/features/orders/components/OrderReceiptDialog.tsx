import { renderToStaticMarkup } from "react-dom/server";
import { useState } from "react";
import { useOrderPayments, useOrderReceipt } from "../queries";
import { PAYMENT_TYPE_LABELS, type Order } from "../types";
import { DialogModal } from "../../../components/ui/DialogModal";
import { Button } from "@heroui/react";
import { Copy, Download, MessageCircle, Printer, X } from "lucide-react";
import { formatDate, formatDateTime, formatMoney } from "../../../lib/format";
import { printReceiptHtml } from "../../../lib/print-receipt";
import { makeReceiptFileName } from "../../../lib/receipt.utils";
import {
  PAYMENT_METHOD_LABELS,
  type OrderCreditPayment,
  type OrderPayment,
} from "../payment-types";

interface OrderReceiptDialogProps {
  // order = orden creada (la que devolvió el POST /orders).
  order: Order;
  // onClose = alCerrar: cierra el diálogo (botón "Entendido", X, backdrop o Esc).
  onClose: () => void;
}

// ReceiptPaymentLine = renglón de pago del recibo: concepto, método,
// cuenta destino si aplica, fecha y monto.
interface ReceiptPaymentLine {
  concept: string;
  methodLabel: string;
  bankAccountLabel?: string | null;
  date: string;
  amountCents: number;
}
// buildPaymentLines = armarPagos: anticipo + abonos + abonos a
// crédito, ordenados por fecha (del más viejo al más nuevo).
const buildPaymentLines = (
  order: Order,
  payments: OrderPayment[],
  creditPayments: OrderCreditPayment[],
): ReceiptPaymentLine[] => {
  const lines: ReceiptPaymentLine[] = [];

  if (order.depositCents > 0) {
    lines.push({
      concept: "Anticipo",
      methodLabel: order.depositMethod
        ? PAYMENT_METHOD_LABELS[order.depositMethod]
        : "—",
      bankAccountLabel: order.depositBankAccountLabel,
      // El anticipo se registra al crear la orden.
      date: order.createdAt,
      amountCents: order.depositCents,
    });
  }

  for (const payment of payments) {
    lines.push({
      concept: "Abono",
      methodLabel: PAYMENT_METHOD_LABELS[payment.method],
      bankAccountLabel: payment.bankAccountLabel,
      date: payment.createdAt,
      amountCents: payment.amountCents,
    });
  }

  for (const payment of creditPayments) {
    lines.push({
      concept: "Abono a crédito",
      methodLabel: PAYMENT_METHOD_LABELS[payment.method],
      bankAccountLabel: payment.bankAccountLabel,
      date: payment.paidAt ?? payment.createdAt,
      amountCents: payment.amountCents,
    });
  }

  return lines.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
};

// buildReceiptText = armarTextoRecibo: versión en texto plano para
// WhatsApp, con el mismo desglose que el recibo impreso.
const buildReceiptText = (
  order: Order,
  lines: ReceiptPaymentLine[],
): string => {
  const parts: string[] = [
    "*A&B Prints*",
    "Lerdo de Tejada 11-A, Centro, 47000 San Juan de los Lagos, Jal.",
    "Tel fijo: 3957256784",
    "Whatsapp: 3951127331",
    "COMPROBANTE DE PEDIDO",
    `Folio: ${order.folio}`,
    formatDateTime(order.createdAt),
    "",
    `Cliente: ${order.customer.name}`,
    `Fecha p/entrega estimada: ${formatDate(order.expectedDeliveryDate)}`,
    "",
    "*ARTÍCULOS*",
  ];

  order.items.forEach((item, index) => {
    parts.push(`${index + 1}. ${item.name}`);
    const detail = [
      item.material && `Material: ${item.material}`,
      item.size && `Talla/medidas: ${item.size}`,
      item.color && `Color: ${item.color}`,
    ]
      .filter(Boolean)
      .join(" • ");
    if (detail) parts.push(detail);
    if (item.description) parts.push(item.description);
    parts.push(
      `${item.quantity} x ${formatMoney(item.unitPriceCents)} = ${formatMoney(item.subtotalCents)}`,
    );
  });

  parts.push("", `Subtotal: ${formatMoney(order.subtotalCents)}`);
  if (order.discountType !== "SIN_DESCUENTO") {
    parts.push(
      `Descuento${order.discountType === "PORCENTAJE" ? ` (${order.discountPercent}%)` : ""}: -${formatMoney(order.discountCents)}`,
    );
  }
  if (order.needsInvoice) {
    parts.push(`IVA (16%): ${formatMoney(order.ivaCents)}`);
  }
  parts.push(`*TOTAL: ${formatMoney(order.totalCents)}*`);

  if (lines.length > 0) {
    parts.push("", "*PAGOS*");
    for (const line of lines) {
      parts.push(
        `${line.concept} 
         — ${formatDate(line.date)}: ${formatMoney(line.amountCents)}`,
      );
    }
    const paidCents = lines.reduce((sum, line) => sum + line.amountCents, 0);
    parts.push(`Total pagado: ${formatMoney(paidCents)}`);
  }

  parts.push(
    `*SALDO PENDIENTE: ${formatMoney(order.balanceCents)}*`,
    "",
    "¡Gracias por su preferencia!",
    "Horario de atención de 09:00 am a 06:00pm <br /> jueves y sabado de 09:00am a 03:00pm domingo no laborable.",
    "Este comprobante de pedido no es una factura ni un CFDI.",
  );

  return parts.join("\n");
};

// whatsappReceiptUrl = enlaceWhatsApp: wa.me con el teléfono del
// cliente (52 si son 10 dígitos) y el recibo en texto.
const whatsappReceiptUrl = (order: Order, text: string) => {
  const digits = order.customer.phone.replace(/\D/g, "");
  const phone = digits.length === 10 ? `52${digits}` : digits;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
};

export function OrderReceiptContent({
  order,
  paymentLines,
}: {
  order: Order;
  paymentLines: ReceiptPaymentLine[];
}) {
  const paidCents = paymentLines.reduce(
    (sum, line) => sum + line.amountCents,
    0,
  );

  return (
    <article className="receipt-paper" aria-label={`Recibo ${order.folio}`}>
      <header>
        <div className="flex flex-col items-center receipt-center">
          <img
            src={`${window.location.origin}/aybprints.svg`}
            alt="A&B Prints"
            style={{
              display: "block",
              width: "110px",
              height: "auto",
              margin: "0 auto 4px",
              // printColorAdjust = ajusteColorImpresion: que el navegador
              // no lave los colores del logo al imprimir.
              printColorAdjust: "exact",
              WebkitPrintColorAdjust: "exact",
            }}
          />
          <h2 className="items-center font-bold text-xl">A&B Prints</h2>
          <p className="text-center text-sm font-semibold">
            Lerdo de Tejada 11-A, Centro, 47000 San Juan de los Lagos, Jal.
          </p>
          <p className="text-center font-normal text-sm">
            Tel fijo: 3957256784
          </p>
          <p className="text-center font-normal text-sm">
            Whatsapp: 3951127331
          </p>
        </div>
        <h3 className="receipt-title">COMPROBANTE DE PEDIDO</h3>
        <p>
          <strong>Folio: {order.folio}</strong>
        </p>
        <p>{formatDateTime(order.createdAt)}</p>
      </header>

      <section className="receipt-section" aria-label="Información del cliente">
        <p className="text-xs">
          <strong>Cliente:</strong> {order.customer.name}
        </p>
        <p className="text-xs">
          <strong>Teléfono:</strong> {order.customer.phone}
        </p>
        <p className="text-xs">
          <strong>Fecha p/entrega prevista:</strong>{" "}
          {formatDate(order.expectedDeliveryDate)}
        </p>
      </section>

      <section className="receipt-section" aria-label="Artículos del pedido">
        <h4 className="receipt-section-title">ARTÍCULOS</h4>
        {order.items.map((item, index) => (
          <div className="receipt-item" key={`${index}-${item.name}`}>
            <p className="receipt-item-name">
              {index + 1}. {item.name}
            </p>
            {(item.material || item.size || item.color) && (
              <p className="receipt-muted">
                {[
                  item.material && `Material: ${item.material}`,
                  item.size && `Talla/medidas: ${item.size}`,
                  item.color && `Color: ${item.color}`,
                ]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
            )}
            {item.description && (
              <p className="receipt-muted">{item.description}</p>
            )}
            <div className="receipt-line">
              <span>
                {item.quantity} x {formatMoney(item.unitPriceCents) ?? 0}
              </span>
              <span>{formatMoney(item.subtotalCents)}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="receipt-section" aria-label="Totales">
        <div className="receipt-line">
          <span>Subtotal</span>
          <span>{formatMoney(order.subtotalCents)}</span>
        </div>
        {order.discountType !== "SIN_DESCUENTO" && (
          <div className="receipt-line">
            <span>
              Descuento
              {order.discountType === "PORCENTAJE"
                ? ` (${order.discountPercent}%)`
                : ""}
            </span>
            <span>-{formatMoney(order.discountCents)}</span>
          </div>
        )}
        {order.needsInvoice && (
          <div className="receipt-line">
            <span>IVA (16%)</span>
            <span>{formatMoney(order.ivaCents)}</span>
          </div>
        )}
        <div className="receipt-line receipt-strong receipt-total">
          <span>TOTAL</span>
          <span>{formatMoney(order.totalCents)}</span>
        </div>
      </section>

      {/* Desglose de pagos con fecha: anticipo, abonos y abonos a
          crédito (efectivo, transferencia o depósito). */}
      {paymentLines.length > 0 && (
        <section className="receipt-section" aria-label="Pagos realizados">
          <h4 className="receipt-section-title">PAGOS</h4>
          {paymentLines.map((line, index) => (
            <div key={index}>
              <div className="receipt-line text-sm">
                <span>
                  {line.concept}
                  {/* (
                    {line.methodLabel} {line.bankAccountLabel ? ` · ${line.bankAccountLabel}` : ""}
                  ) */}
                </span>
                <span>{formatMoney(line.amountCents)}</span>
              </div>
              <p className="receipt-muted">{formatDate(line.date)}</p>
            </div>
          ))}
          <div className="receipt-line receipt-strong">
            <span>Total pagado</span>
            <span>{formatMoney(paidCents)}</span>
          </div>
        </section>
      )}

      <section className="receipt-section" aria-label="Saldo">
        <div className="receipt-line receipt-strong receipt-balance">
          <span>SALDO PENDIENTE</span>
          <span>{formatMoney(order.balanceCents)}</span>
        </div>
      </section>

      <footer className="receipt-center receipt-footer">
        <p>¡Gracias por su preferencia!</p>
        <p className="text-xs">
          Horario de atención de 09:00 am a 06:00pm <br /> jueves y sabado de
          09:00am a 03:00pm domingo no laborable.
        </p>
        <p>Este comprobante de pedido no es una factura ni un CFDI.</p>
      </footer>
    </article>
  );
}

export const OrderReceiptDialog = ({
  order,
  onClose,
}: OrderReceiptDialogProps) => {
  // Historial de pagos de la orden (abonos, devoluciones y abonos a
  // crédito). El anticipo viene en la propia orden.
  const { data: history } = useOrderPayments(order.id);
  const paymentLines = buildPaymentLines(
    order,
    history?.payments ?? [],
    history?.creditPayments ?? [],
  );

  const handlePrint = () => {
    // Imprime un documento independiente, sin estilos del modal
    const html = renderToStaticMarkup(
      <OrderReceiptContent order={order} paymentLines={paymentLines} />,
    );
    printReceiptHtml(html, makeReceiptFileName(order.folio, order.createdAt));
  };

  const handleWhatsapp = () => {
    const text = buildReceiptText(order, paymentLines);
    window.open(whatsappReceiptUrl(order, text), "_blank", "noreferrer");
  };

  return (
    <DialogModal
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Recibo de orden"
      description=""
      size="lg"
      isDismissable
      footer={
        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="secondary" onPress={onClose}>
            <X size={16} /> Cerrar
          </Button>
          <Button type="button" variant="secondary" onPress={handleWhatsapp}>
            <MessageCircle size={16} /> Enviar por WhatsApp
          </Button>
          <Button type="button" variant="primary" onPress={handlePrint}>
            <Printer size={16} /> Imprimir recibo
          </Button>
        </div>
      }
    >
      <div className="receipt-preview-scroll rounded-xl bg-default-100 p-3 sm:p-5">
        <OrderReceiptContent order={order} paymentLines={paymentLines} />
      </div>
    </DialogModal>
  );
};
