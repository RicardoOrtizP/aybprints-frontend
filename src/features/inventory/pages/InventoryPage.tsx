import { useState } from "react";
import { useDebounceValue } from "../../../hooks/useDebounce";
import { useProducts } from "../queries";
import { useToggleProductActive } from "../mutations";
import { PageTransition } from "../../../components/PageTransition";
import { PageHeader } from "../../../components/ui/PageHeader";
import {
  Button,
  Input,
  Label,
  TextField,
  Select,
  ListBox,
} from "@heroui/react";
import { Boxes, Pause, Plus, Search } from "lucide-react";
import { DialogModal } from "../../../components/ui/DialogModal";
import { EmptyState } from "../../../components/ui/EmptyState";
import { ProductRow } from "../components/ProductRow";
import { ProductForm } from "../components/ProductForm";
import { EditProductDialog } from "../components/EditProductDialog";
import { getApiErrorMessage } from "../../../lib/api-error";
import { ResultDialog } from "../../../components/ui/ResultDialog";

// StatusFilter = filtro de estado de la lista.
type StatusFilter = "all" | "active" | "paused";

const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Activos" },
  { value: "paused", label: "En pausa" },
];

export const InventoryPage = () => {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounceValue(search, 400);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  // toggleResult = resultado de pausar o reactivar desde la lista, para
  // el diálogo de confirmación: éxito con el nombre del artículo, o
  // error con el mensaje del servidor.
  const [toggleResult, setToggleResult] = useState<
    | { kind: "success"; name: string; isActive: boolean }
    | { kind: "error"; name: string; isActive: boolean; message: string }
    | null
  >(null);

  // isActive = undefined (todos), true (activos) o false (en pausa).
  const { data, isLoading, isError } = useProducts({
    search: debouncedSearch.trim() || undefined,
    isActive: statusFilter === "all" ? undefined : statusFilter === "active",
    page,
    limit: 20,
  });
  const products = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;

  const toggleActive = useToggleProductActive();

  // Cambiar de filtro o de búsqueda vuelve a la primera página:
  // la página 3 del filtro anterior puede no existir en el nuevo.
  const applySearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };
  const applyStatusFilter = (value: StatusFilter) => {
    setStatusFilter(value);
    setPage(1);
  };

  const lowStockTotal = products.filter((p) => p.lowStockCount > 0).length;
  const pausedTotal = products.filter((p) => !p.isActive).length;

  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Catálogo"
          subtitle="Artículos del taller: variantes con su existencia, opciones que cambian el precio y pausa por temporada."
          actions={
            <Button variant="primary" onPress={() => setCreateOpen(true)}>
              <Plus size={16} /> Nuevo artículo
            </Button>
          }
          kpis={[
            {
              label: "Artículos",
              value: data ? String(data.total) : "—",
              icon: Boxes,
              tone: "default",
            },
            {
              label: "Con stock bajo",
              value: String(lowStockTotal),
              icon: Boxes,
              tone: "amber",
            },
            {
              label: "En pausa",
              value: String(pausedTotal),
              icon: Pause,
              tone: "default",
            },
          ]}
        />

        <div className="flex flex-wrap gap-2">
          <TextField
            name="search"
            value={search}
            onChange={applySearch}
            aria-label="Buscar artículo"
            className="flex w-72 flex-col gap-1.5"
          >
            <Label>Buscar</Label>
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <Input placeholder="Nombre o SKU…" className="w-full pl-9" />
            </div>
          </TextField>
          <Select.Root
            name="statusFilter"
            aria-label="Filtrar por estado"
            selectedKey={statusFilter}
            onSelectionChange={(key) =>
              applyStatusFilter((key as StatusFilter) ?? "all")
            }
            className="flex w-40 flex-col gap-1.5"
          >
            <Label>Estado</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {STATUS_FILTER_OPTIONS.map((opt) => (
                  <ListBox.Item
                    key={opt.value}
                    id={opt.value}
                    textValue={opt.label}
                  >
                    <Label>{opt.label}</Label>
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select.Root>
        </div>

        {isLoading && (
          <div
            className="flex animate-pulse flex-col gap-3"
            aria-label="Cargando catálogo"
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-16 rounded-xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
              />
            ))}
          </div>
        )}
        {isError && (
          <p className="text-red-600 dark:text-red-400">
            No se pudo cargar el catálogo.
          </p>
        )}
        {!isLoading && !isError && products.length === 0 && (
          <EmptyState
            icon={Boxes}
            title="No hay artículos en el catálogo"
            description={
              search || statusFilter !== "all"
                ? "Prueba con otra búsqueda u otro filtro."
                : "Crea el primer artículo con el botón “Nuevo artículo”."
            }
          />
        )}

        {!isLoading && !isError && products.length > 0 && (
          <div className="flex flex-col gap-2">
            {products.map((p) => (
              <ProductRow
                key={p.id}
                product={p}
                isToggling={
                  toggleActive.isPending && toggleActive.variables?.id === p.id
                }
                onEdit={() => setEditingId(p.id)}
                onToggleActive={() =>
                  toggleActive.mutate(
                    { id: p.id, isActive: !p.isActive },
                    {
                      onSuccess: () =>
                        setToggleResult({
                          kind: "success",
                          name: p.name,
                          isActive: !p.isActive,
                        }),
                      onError: (error) =>
                        setToggleResult({
                          kind: "error",
                          name: p.name,
                          isActive: !p.isActive,
                          message: getApiErrorMessage(error),
                        }),
                    },
                  )
                }
              />
            ))}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <Button
                  variant="secondary"
                  onPress={() => setPage((n) => Math.max(1, n - 1))}
                  isDisabled={page <= 1}
                >
                  Anterior
                </Button>
                <span className="text-sm text-muted">
                  Página {page} de {totalPages}
                </span>
                <Button
                  variant="secondary"
                  onPress={() => setPage((n) => Math.min(totalPages, n + 1))}
                  isDisabled={page >= totalPages}
                >
                  Siguiente
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal de alta: el mismo ProductForm que la edición, sin producto. */}
      <DialogModal
        isOpen={createOpen}
        onOpenChange={(open) => {
          if (!open) setCreateOpen(false);
        }}
        title="Nuevo artículo"
        description="Registra un artículo del catálogo con sus variantes y sus opciones de precio."
        size="lg"
        maxWidthClass="max-w-3xl!"
      >
        <ProductForm
          onSuccess={() => setCreateOpen(false)}
          onClose={() => setCreateOpen(false)}
        />
      </DialogModal>

      {/* Modal de edición: carga el detalle y precarga el mismo formulario. */}
      {editingId !== null && (
        <EditProductDialog
          productId={editingId}
          onClose={() => setEditingId(null)}
        />
      )}

      {/* Confirmación de pausar / reactivar desde la lista. */}
      {toggleResult && (
        <ResultDialog
          isOpen
          onOpenChange={(open) => {
            if (!open) setToggleResult(null);
          }}
          kind={toggleResult.kind}
          title={
            toggleResult.kind === "success"
              ? toggleResult.isActive
                ? "¡Artículo reactivado!"
                : "¡Artículo pausado!"
              : toggleResult.isActive
                ? "No se pudo reactivar el artículo"
                : "No se pudo pausar el artículo"
          }
          description={
            toggleResult.kind === "success"
              ? toggleResult.isActive
                ? `"${toggleResult.name}" volvió a estar activo en el catálogo.`
                : `"${toggleResult.name}" quedó en pausa: ya no aparece en el formulario de pedidos ni genera alertas de stock bajo.`
              : toggleResult.message
          }
          onConfirm={() => setToggleResult(null)}
        />
      )}
    </PageTransition>
  );
};
