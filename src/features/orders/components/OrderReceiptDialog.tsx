import { renderToStaticMarkup } from "react-dom/server";
import { useState } from "react";
import { useOrderReceipt } from "../queries";
import { PAYMENT_TYPE_LABELS, type Order } from "../types";
import { DialogModal } from "../../../components/ui/DialogModal";
import { Button } from "@heroui/react";
import { Copy, Download, MessageCircle, Printer, X } from "lucide-react";
import { formatDate, formatDateTime, formatMoney } from "../../../lib/format";
import { printReceiptHtml } from "../../../lib/print-receipt";
import { makeReceiptFileName } from "../../../lib/receipt.utils";

interface OrderReceiptDialogProps {
  // order = orden creada (la que devolvió el POST /orders).
  order: Order;
  // onClose = alCerrar: cierra el diálogo (botón "Entendido", X, backdrop o Esc).
  onClose: () => void;
}

export function OrderReceiptContent({ order }: { order: Order }) {
  return (
    <article className="receipt-paper" aria-label={`Recibo ${order.folio}`}>
      <header>
        <h2>A&B Prints</h2>
        <p>Aquí va la dirección</p>
        <p>Aquí va el teléfono</p>
        <h3 className="receipt-title">COMPROBANTE DE PEDIDO</h3>
        <p>
          <strong>Folio: {order.folio}</strong>
        </p>
        <p>{formatDateTime(order.createdAt)}</p>
      </header>

      <section className="receipt-section" aria-label="Información del cliente">
        <p>
          <strong>Cliente:</strong> {order.customer.name}
        </p>
        <p>
          <strong>Teléfono:</strong> {order.customer.phone}
        </p>
        <p>
          <strong>Fecha de entrega:</strong>{" "}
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
        <div className="receipt-line">
          <span>Anticipo</span>
          <span>-{formatMoney(order.depositCents)}</span>
        </div>
        <div className="receipt-line receipt-strong receipt-balance">
          <span>SALDO PENDIENTE</span>
          <span>{formatMoney(order.balanceCents)}</span>
        </div>
      </section>

      <footer className="receipt-center receipt-footer">
        <p>¡Gracias por su preferencia!</p>
        <p>Este comprobante de pedido no es una factura ni un CFDI.</p>
      </footer>
    </article>
  );
}

export const OrderReceiptDialog = ({
  order,
  onClose,
}: OrderReceiptDialogProps) => {
  const handlePrint = () => {
    // Imprime un documento independiente, si estilos del modal
    const html = renderToStaticMarkup(<OrderReceiptContent order={order} />);
    printReceiptHtml(html, makeReceiptFileName(order.folio, order.createdAt));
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
          <Button type="button" variant="primary" onPress={handlePrint}>
            <Printer size={16} /> Imprimir recibo
          </Button>
        </div>
      }
    >
      <div className="receipt-preview-scroll rounded-xl bg-default-100 p-3 sm:p-5">
        <OrderReceiptContent order={order} />
      </div>
    </DialogModal>
  );
};
