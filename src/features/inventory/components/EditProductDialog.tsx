// EditProductDialog = modal de edición: carga el detalle del artículo y,

import { Button } from "@heroui/react";
import { DialogModal } from "../../../components/ui/DialogModal";
import { Loader } from "../../../components/ui/PageLoader";
import { useProduct } from "../queries";
import { ProductForm } from "./ProductForm";

// cuando llega, precarga el mismo ProductForm de la alta.
export const EditProductDialog = ({
  productId,
  onClose,
}: {
  productId: string;
  onClose: () => void;
}) => {
  const { data: product, isLoading, isError } = useProduct(productId);
  return (
    <DialogModal
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={product ? `Editar ${product.name}` : "Editar artículo"}
      description="Los cambios reemplazan las variantes y los grupos de opciones del artículo."
      size="lg"
      maxWidthClass="max-w-3xl!"
    >
      {isLoading && (
        <div className="py-10">
          <Loader
            title="Cargando artículo."
            description="Trayendo sus variantes y sus grupos de opciones."
          />
        </div>
      )}
      {isError && (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <p className="text-red-600 dark:text-red-400">
            No se pudo cargar el artículo. Inténtalo de nuevo.
          </p>
          <Button variant="secondary" onPress={onClose}>
            Cerrar
          </Button>
        </div>
      )}
      {product && (
        <ProductForm product={product} onSuccess={onClose} onClose={onClose} />
      )}
    </DialogModal>
  );
};
