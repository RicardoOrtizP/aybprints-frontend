import { Button, Modal } from "@heroui/react";
import { X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

export type DialogSize = ComponentProps<typeof Modal.Container>["size"];

export interface DialogProps {
  isOpen: boolean; // true - abierto, lo controla el padre
  onOpenChange: (open: boolean) => void; // se llama con false al cerrar (X, cancelar, backdrop, Escape)
  title: string; // Titulo del modal
  description?: string; // Texto corto bajo el titulo
  children: ReactNode; // cuerpo del modal
  size?: DialogSize; // Tamaño del modal
  footer?: ReactNode; // Pie a media si lo pasas, manda el y no se pinta el pie estandar
  cancelLabel?: string; // Texto del boton cancelar
  confirmLabel?: string; // Texto del boton confirmar
  onConfirm?: () => void; // Que hace Confirmar cuando no hay formId
  isConfirming?: boolean; // guardando el confirmar muestra spinner y de deshabilitan los botones
  isConfirmDisabled?: boolean; // Confirmar deshabilitado (por ejemplo formulario invalido)
  confirmTone?: "primary" | "danger"; // Tono del botón confirmar , primary (guardar) o danger (eliminar)
  formId?: string; // Id form del cuerpo confirmar lo envia type submit
  isDismissable?: boolean; // true, se cierra con clic en el fondo, false solo con botones
  hideCloseButton?: boolean; // true, sin el boton X en el encabezado
  maxWidthClass?: string;
}

export function DialogModal({
  isOpen,
  onOpenChange,
  title,
  description,
  children,
  size = "md",
  footer,
  cancelLabel = "Cancelar",
  confirmLabel = "Guardar",
  onConfirm,
  isConfirming = false,
  isConfirmDisabled = false,
  confirmTone = "primary",
  formId,
  isDismissable = true,
  hideCloseButton = false,
  maxWidthClass,
}: DialogProps) {
  const showDefaultFooter =
    footer === undefined && (onConfirm !== undefined || formId !== undefined);

  const submitForm = () => {
    if (!formId) return;
    const form = document.getElementById(formId) as HTMLFormElement | null;
    form?.requestSubmit();
  };

  return (
    <Modal.Backdrop
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable={isDismissable}
      isKeyboardDismissDisabled={!isDismissable}
      className="backdrop-blur-xs"
    >
      <Modal.Container size={size} placement="center">
        <Modal.Dialog className={`dark:bg-zinc-800 ${maxWidthClass}`}>
          <Modal.Header>
            <Modal.Heading>{title}</Modal.Heading>
            {!hideCloseButton && (
              <Modal.CloseTrigger aria-label="Cerrar">
                <X size={18} />
              </Modal.CloseTrigger>
            )}
          </Modal.Header>
          <Modal.Body>
            {description && <p className="text-sm text-muted">{description}</p>}
            {children}
          </Modal.Body>
          {footer !== undefined ? (
            <Modal.Footer>{footer}</Modal.Footer>
          ) : showDefaultFooter ? (
            <Modal.Footer>
              <Button
                variant="secondary"
                onPress={() => onOpenChange(false)}
                isDisabled={isConfirming}
              >
                {cancelLabel}
              </Button>
              <Button
                variant={confirmTone === "danger" ? "danger" : "primary"}
                isPending={isConfirming}
                isDisabled={isConfirmDisabled}
                onPress={formId ? submitForm : onConfirm}
              >
                {confirmLabel}
              </Button>
            </Modal.Footer>
          ) : null}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
