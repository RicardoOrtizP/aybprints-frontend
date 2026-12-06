// ---------------------------------------------------------------------------
// Tipos del modulo Inventario.
// isLowStock = tieneStockBajo: compara el stock con el umbral del producto
// segun su operador (MENOR_QUE o MENOR_O_IGUAL). Cada producto tiene su
// propia configuracion de alerta, que el usuario puede desactivar.
// ---------------------------------------------------------------------------

export type AlertOperator = "MENOR_QUE" | "MENOR_O_IGUAL";

export const ALERT_OPERATOR_LABELS: Record<AlertOperator, string> = {
  MENOR_QUE: "Menor que",
  MENOR_O_IGUAL: "Menor o igual que",
};

export interface Product {
  id: string;
  name: string;
  sku?: string | null;
  category?: string | null;
  priceCents: number;
  stock: number;
  alertThreshold: number;
  alertsEnabled: boolean;
  alertOperator: AlertOperator;
  createdAt?: string;
  updatedAt?: string;
}
