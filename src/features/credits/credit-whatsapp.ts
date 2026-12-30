// formatLongDateEs = fechaLargaEnEspanol: "sábado 16 de enero de 2027".
// Se arma por partes (día de semana + día + mes + año) porque el
// formato largo de Intl en es-MX mete una coma: "sábado, 16 de enero…".
// Si el backend manda solo la fecha ("2027-01-16", sin hora), se lee

import { formatMoney } from "../../lib/format";
import type { Credit } from "./types";

// tal cual en UTC para que la zona horaria no la recorra al viernes.
export const formatLongDateEs = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const date = dateOnly ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const parts = new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: dateOnly ? "UTC" : "America/Mexico_City",
  }).formatToParts(date);
  const part = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")} de ${part("month")} de ${part("year")}`;
};

// CreditForWhatsapp = creditoParaWhatsapp: lo mínimo que necesita el
// mensaje (el crédito completo del corte/detalle cumple de sobra).
export type CreditForWhatsapp = Pick<
  Credit,
  | "customerName"
  | "customerPhone"
  | "orderFolio"
  | "totalCents"
  | "paidCents"
  | "remainingCents"
  | "dueDate"
  | "status"
>;

// creditWhatsappText = textoDeWhatsappDelCredito: el mensaje según el
// estatus. Al corriente comparte el estado e invita a abonar cuando
// guste; vencido recuerda el monto pendiente y pide contactar para
// liquidar. Un crédito saldado no se manda por WhatsApp (la UI esconde
// el botón), pero si llegara, cae en el texto de estado.
export const creditWhatsappText = (credit: CreditForWhatsapp): string => {
  // orderPart = parteDeLaOrden: " (orden FOL…)" solo si hay folio.
  const orderPart = credit.orderFolio ? ` (orden ${credit.orderFolio})` : "";
  const total = formatMoney(credit.totalCents);
  const paid = formatMoney(credit.paidCents);
  const remaining = formatMoney(credit.remainingCents);
  const dueDate = formatLongDateEs(credit.dueDate);

  if (credit.status === "VENCIDO") {
    return `Hola ${credit.customerName ?? "cliente"}, te recordamos que tu crédito de A&B Prints${orderPart} está vencido: Total: ${total} · Abonado: ${paid} · Monto pendiente: ${remaining}. Fecha de vencimiento: ${dueDate}. Por favor de pasar a liquidarlo. ¡Gracias!`;
  }
  return `Hola ${credit.customerName ?? "cliente"}, te compartimos tu estado de crédito de A&B Prints${orderPart}: Total: ${total} · Abonado: ${paid} · Saldo pendiente: ${remaining}. Tu crédito vence el ${dueDate}. Puedes abonar cuando gustes. ¡Gracias!`;
};

// creditWhatsappUrl = enlaceDeWhatsappDelCredito: wa.me al teléfono del
// cliente con el mensaje prellenado (codificado para URL).
export const creditWhatsappUrl = (credit: CreditForWhatsapp): string => {
  const digits = (credit.customerPhone ?? "").replace(/\D/g, "");
  const phone = digits.length === 10 ? `52${digits}` : digits;
  return `https://wa.me/${phone}?text=${encodeURIComponent(creditWhatsappText(credit))}`;
};
