// ---------------------------------------------------------------------------
// ResultDialog.tsx = diálogo de resultado reutilizable (HeroUI v3.2.8).
// Para los "ya quedó" y los "no se pudo" de la app: guardar un artículo,
// crear un pedido, cerrar caja... Un solo botón para cerrar; el padre
// decide qué pasa al aceptar (ej. cerrar el formulario que lo abrió).
//
// Uso típico (el formulario guarda el resultado en estado):
//   const [result, setResult] = useState<{ kind: 'success' | 'error'; ... } | null>(null)
//   <ResultDialog
//     isOpen={result !== null}
//     onOpenChange={(open) => { if (!open) setResult(null) }}
//     kind={result.kind}
//     title="¡Artículo guardado!"
//     description={`"${name}" quedó registrado en el catálogo.`}
//     onConfirm={() => { setResult(null); onSuccess() }}
//   />
//
// OJO: si el diálogo se abre ENCIMA de otro modal (como el formulario
// que lo disparó), al cerrarlo con Escape o con el fondo también se
// dispara onOpenChange(false): el padre debe hacer ahí lo mismo que en
// onConfirm, o el usuario cerraría el resultado y se quedaría mirando
// el formulario abierto.
// ---------------------------------------------------------------------------

import { Button } from "@heroui/react";
import { DialogModal } from "./DialogModal";
import { CircleCheck, X } from "lucide-react";

export type ResultKind = "success" | "error";

export interface ResultDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  kind: ResultKind;
  title: string;
  description?: string;
  confirmLabel?: string;
  onConfirm: () => void;
}

export function ResultDialog({
  isOpen,
  onOpenChange,
  kind,
  title,
  description,
  confirmLabel,
  onConfirm,
}: ResultDialogProps) {
  const isSuccess = kind === "success";

  return (
    <DialogModal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={title}
      size="sm"
      footer={
        <Button variant="primary" onPress={onConfirm} className="w-full">
          {confirmLabel ?? (isSuccess ? "Listo" : "Entendido")}
        </Button>
      }
    >
      <div className="flex flex-col items-center gap-3 py-2 text-center">
        <span
          className={
            isSuccess
              ? "flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300"
              : "flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300"
          }
        >
          {isSuccess ? <CircleCheck size={32} /> : <X size={32} />}
        </span>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
    </DialogModal>
  );
}
