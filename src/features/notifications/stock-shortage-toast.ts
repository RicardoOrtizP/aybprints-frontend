import { showApiWarning } from "../../lib/api-error";
import type { StockShortage } from "../orders/types";

export const showStockShortagesWarning = (
  shortages: StockShortage[] | undefined,
  folio: string,
): void => {
  if (!shortages || shortages.length === 0) return;
  // Una línea por faltante: «Faltan 3 Playera Mujer (Blanca · M)».
  const lines = shortages.map((s) => {
    const variant = s.variantLabel ? ` (${s.variantLabel})` : "";
    return `Faltan ${s.missingQuantity} ${s.productName}${variant}`;
  });
  showApiWarning(
    `Pedido ${folio} guardado con faltante de stock`,
    `${lines.join(". ")}. Quedó en la campana de notificaciones.`,
  );
};
