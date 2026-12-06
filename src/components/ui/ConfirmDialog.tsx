import { AlertDialog, Button } from "@heroui/react";
import type { ReactNode } from "react";

export type ConfirmTone = "danger" | "primary";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
  isConfirming?: boolean;
  onConfirm: () => void;
}

export function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  tone = "danger",
  isConfirming = false,
  onConfirm,
}: ConfirmDialogProps) {
  const close = () => onOpenChange(false);

  return (
    <AlertDialog.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <AlertDialog.Container placement="center" size="sm">
        <AlertDialog.Dialog>
          <AlertDialog.Header>
            {/* Icono según el tono: peligro por defecto, acento si no
                  es destructivo. Sin children pinta su icono por defecto. */}
            <AlertDialog.Icon
              status={tone === "danger" ? "danger" : "accent"}
            />
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          {description && <AlertDialog.Body>{description}</AlertDialog.Body>}
          <AlertDialog.Footer>
            <Button
              variant="secondary"
              onPress={close}
              isDisabled={isConfirming}
            >
              {cancelLabel}
            </Button>
            <Button
              variant={tone === "danger" ? "danger" : "primary"}
              onPress={onConfirm}
              isPending={isConfirming}
            >
              {confirmLabel}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
