import { Button, Chip } from "@heroui/react";
import { formatMoney } from "../../../lib/format";
import type { ProductSummary } from "../types";
import { Pause, Pencil, Play } from "lucide-react";

// ProductRow = fila de un artículo en la lista.
export const ProductRow = ({
  product,
  isToggling,
  onEdit,
  onToggleActive,
}: {
  product: ProductSummary;
  isToggling: boolean;
  onEdit: () => void;
  onToggleActive: () => void;
}) => (
  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
    <div className="min-w-44 flex-1">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <p className="font-semibold text-zinc-900 dark:text-slate-200">
          {product.name}
        </p>
        {product.sku && (
          <span className="text-xs text-muted text-zinc-900 dark:text-slate-400">
            SKU {product.sku}
          </span>
        )}
      </div>
      <p className="text-sm text-muted text-zinc-900 dark:text-slate-400">
        Precio base {formatMoney(product.priceCents)} · Existencia{" "}
        {product.totalStock} uds. · {product.variantsCount} variante
        {product.variantsCount === 1 ? "" : "s"} · {product.optionGroupsCount}{" "}
        grupo{product.optionGroupsCount === 1 ? "" : "s"} de opciones · Alerta ≤{" "}
        {product.alertThreshold} uds.
      </p>
      {!product.isActive && (
        <p className="text-xs text-muted">
          En pausa: no aparece en el formulario de pedidos ni genera alertas de
          stock bajo.
        </p>
      )}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <Chip color={product.isActive ? "success" : "default"}>
        {product.isActive ? "Activo" : "En pausa"}
      </Chip>
      {/* El indicador de stock bajo solo tiene sentido con el artículo
          activo: en pausa no se generan alertas. Agotado y stock bajo
          son independientes: un artículo puede tener variantes en
          ambos estados a la vez. */}
      {product.isActive && product.lowStockCount > 0 && (
        <Chip color="warning">Stock bajo ({product.lowStockCount})</Chip>
      )}
      {product.isActive && product.outOfStockCount > 0 && (
        <Chip color="danger">Agotado ({product.outOfStockCount})</Chip>
      )}
      <Button
        type="button"
        variant="secondary"
        onPress={onEdit}
        aria-label={`Editar ${product.name}`}
      >
        <Pencil size={16} /> Editar
      </Button>
      <Button
        type="button"
        variant="ghost"
        onPress={onToggleActive}
        isPending={isToggling}
        aria-label={
          product.isActive
            ? `Pausar ${product.name}`
            : `Reactivar ${product.name}`
        }
      >
        {product.isActive ? (
          <>
            <Pause size={16} /> Pausar
          </>
        ) : (
          <>
            <Play size={16} /> Reactivar
          </>
        )}
      </Button>
    </div>
  </div>
);
