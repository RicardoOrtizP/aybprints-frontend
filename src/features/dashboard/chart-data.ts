// ---------------------------------------------------------------------------
// Datos y colores de la gráfica "Ingresos por día".
//
// Diseño aprobado por Richard (2026-12-21): gráfica de LÍNEAS
// (LineChart de Recharts) con 4 líneas, una por serie, y un punto en
// cada día:
//   - Total de órdenes en GRIS y MÁS GRUESA (strokeWidth 4): lo
//     vendido cada día (revenueCents, sin cancelados). Pedido textual
//     de Richard: "el total de orden que sea tambien una linea pero
//     mas gruesa".
//   - Efectivo VERDE, transferencia NARANJA y depósito PÚRPURA
//     (strokeWidth 2.5): lo cobrado cada día por método
//     (collectedByMethodCents diario), con su valor real con signo.
//     Si un método baja de cero, ese día se devolvió más de lo que
//     entró por ese método; la línea del cero (ReferenceLine en la
//     página) lo separa de lo cobrado.
// Antes eran barras apiladas con cada método partido en positivo y
// negativo más un puente invisible para que la pila no empalmara los
// signos. Con líneas eso ya no hace falta: cada método es una sola
// línea con su signo real, así que el renglón quedó simple, sin
// campos partidos ni puente.
// Los mismos colores se usan en el desglose del KPI "Cobrado en el
// periodo", para que el ojo conecte KPI y gráfica sin leer etiquetas.
//
// Textos según el tema (pedido textual de Richard: "en el tema oscuro
// los textos sean text-slate-200 en tema claro sea text-zinc-900"):
// REVENUE_CHART_TEXT_CLASS trae esas dos clases de Tailwind. La página
// la pone en el contenedor de la gráfica (los ejes y la leyenda de
// Recharts heredan ese color con fill: 'currentColor' y un span en el
// formatter de la leyenda), en el título y la descripción de la
// tarjeta y en el tooltip. El tema se detecta con la variante dark:
// de Tailwind (clase dark en un ancestro), igual que el resto de la
// página.
// ---------------------------------------------------------------------------

import type { CollectedByMethodCents, DashboardRevenueDay } from "./types";
import { toSafeNumber } from "./normalize";
import { formatMoney } from "../../lib/format";

// REVENUE_TOTAL_COLOR = colorTotalOrdenes: el gris de la línea del total.
export const REVENUE_TOTAL_COLOR = "#9CA3AF";
// REVENUE_TOTAL_LABEL = etiquetaTotalOrdenes: nombre de la serie gris en
// leyenda y tooltip.
export const REVENUE_TOTAL_LABEL = "Total de órdenes";
// REVENUE_TOTAL_STROKE_WIDTH = grosorLineaTotalOrdenes: la línea del
// total va más gruesa que las de los métodos, como pidió Richard.
export const REVENUE_TOTAL_STROKE_WIDTH = 4;
// COLLECTED_STROKE_WIDTH = grosorLineasMetodos: grosor de las líneas de
// efectivo, transferencia y depósito.
export const COLLECTED_STROKE_WIDTH = 2.5;
// REVENUE_CHART_TEXT_CLASS = claseTextoGraficaIngresos: color de los
// textos de la gráfica según el tema (claro zinc-900, oscuro
// slate-200). La página la aplica al contenedor de la gráfica, al
// título y descripción de la tarjeta, a la leyenda y al tooltip.
export const REVENUE_CHART_TEXT_CLASS = "text-slate-500";

// CollectedMethod = metodoDeCobro: una fila del desglose por método,
// con su clave del backend, su etiqueta en español, su color y la
// clave plana que usa la gráfica (Recharts lee claves planas del
// renglón): chartKey es el valor real con signo del método, el mismo
// que pinta su línea y el que muestra el tooltip.
export interface CollectedMethod {
  key: keyof CollectedByMethodCents;
  label: string;
  color: string;
  chartKey: "efectivoCents" | "transferenciaCents" | "depositoCents";
}

// COLLECTED_METHODS = metodosDeCobro: efectivo verde, transferencia
// naranja y depósito púrpura, en ese orden (el de las líneas en la
// gráfica y el del desglose en el KPI Cobrado).
export const COLLECTED_METHODS: CollectedMethod[] = [
  {
    key: "EFECTIVO",
    label: "Efectivo",
    color: "#16A34A",
    chartKey: "efectivoCents",
  },
  {
    key: "TRANSFERENCIA",
    label: "Transferencia",
    color: "#F97316",
    chartKey: "transferenciaCents",
  },
  {
    key: "DEPOSITO",
    label: "Depósito",
    color: "#9333EA",
    chartKey: "depositoCents",
  },
];

// RevenueChartRow = renglonGraficaIngresos: un día ya aplanado para
// Recharts: el total de órdenes (línea gris), el total cobrado del
// día para el tooltip y los tres métodos con su valor real con signo
// (efectivoCents y demás), que es lo que pinta cada línea. Sin campos
// partidos por signo ni puente: eso era de las barras apiladas.
export interface RevenueChartRow {
  date: string;
  revenueCents: number;
  collectedCents: number;
  efectivoCents: number;
  transferenciaCents: number;
  depositoCents: number;
}

// buildRevenueChartData = construirDatosGraficaIngresos: aplana
// revenueByDay para la gráfica, un renglón por día con los métodos en
// su valor real con signo. Defensivo: si un día viene sin desglose por
// método (backend viejo), sus tres métodos quedan en 0 y solo se
// pinta la línea gris del total; nunca sale un NaN.
export const buildRevenueChartData = (
  days: DashboardRevenueDay[],
): RevenueChartRow[] =>
  (Array.isArray(days) ? days : []).map((day) => ({
    date: typeof day?.date === "string" ? day.date : "",
    revenueCents: toSafeNumber(day?.revenueCents),
    collectedCents: toSafeNumber(day?.collectedCents),
    efectivoCents: toSafeNumber(day?.collectedByMethodCents?.EFECTIVO),
    transferenciaCents: toSafeNumber(
      day?.collectedByMethodCents?.TRANSFERENCIA,
    ),
    depositoCents: toSafeNumber(day?.collectedByMethodCents?.DEPOSITO),
  }));

// RevenueChartSeries = serieGraficaIngresos: cómo se pinta cada línea
// (clave del renglón, nombre en español, color y grosor). La página
// mapea esto a los <Line> de Recharts. strokeWidth = grosorLinea: el
// total va en 4 (más grueso) y cada método en 2.5.
export interface RevenueChartSeries {
  dataKey: "revenueCents" | CollectedMethod["chartKey"];
  name: string;
  color: string;
  strokeWidth: number;
}

// REVENUE_CHART_SERIES = seriesGraficaIngresos: las 4 líneas de la
// gráfica en orden de leyenda: primero el total de órdenes (gris, más
// grueso) y luego efectivo, transferencia y depósito con los colores
// de COLLECTED_METHODS. Una línea por método, así que la leyenda trae
// 4 entradas sin duplicados.
export const REVENUE_CHART_SERIES: RevenueChartSeries[] = [
  {
    dataKey: "revenueCents",
    name: REVENUE_TOTAL_LABEL,
    color: REVENUE_TOTAL_COLOR,
    strokeWidth: REVENUE_TOTAL_STROKE_WIDTH,
  },
  ...COLLECTED_METHODS.map(
    (method): RevenueChartSeries => ({
      dataKey: method.chartKey,
      name: method.label,
      color: method.color,
      strokeWidth: COLLECTED_STROKE_WIDTH,
    }),
  ),
];

// RevenueTooltipLine = lineaTooltipIngresos: una línea del tooltip del
// día (etiqueta, monto ya formateado y color del punto).
export interface RevenueTooltipLine {
  label: string;
  value: string;
  color: string;
}

// buildRevenueTooltipLines = construirLineasTooltip: las líneas en
// español del tooltip de un día: total de órdenes (gris), cada método
// con su color y el total cobrado. Cada método se lee de su campo
// real con signo (chartKey), el mismo que pinta su línea, así el
// tooltip muestra una sola línea por método y con su signo
// (ej. Efectivo -$2,115.00). Los montos van formateados con
// formatMoney (centavos -> pesos MXN).
export const buildRevenueTooltipLines = (
  row: RevenueChartRow,
): RevenueTooltipLine[] => [
  {
    label: REVENUE_TOTAL_LABEL,
    value: formatMoney(toSafeNumber(row?.revenueCents)),
    color: REVENUE_TOTAL_COLOR,
  },
  ...COLLECTED_METHODS.map((method) => ({
    label: method.label,
    value: formatMoney(toSafeNumber(row?.[method.chartKey])),
    color: method.color,
  })),
  {
    label: "Cobrado en el día",
    value: formatMoney(toSafeNumber(row?.collectedCents)),
    // Gris pizarra medio: el punto se ve en tema claro y en oscuro.
    color: "#64748B",
  },
];
