// ---------------------------------------------------------------------------
// SectionHeader = encabezado de una sección del formulario: número de
// paso en un círculo (para que el ojo siga el orden: 1 datos, 2
// variantes, 3 opciones) + título + descripción opcional.
// ---------------------------------------------------------------------------
export const SectionHeader = ({
  step,
  title,
  description,
}: {
  step: number;
  title: string;
  description?: string;
}) => (
  <div className="flex flex-col gap-1">
    <div className="flex items-center gap-2.5">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
        {step}
      </span>
      <h3 className="text-sm font-semibold">{title}</h3>
    </div>
    {description && <p className="text-sm text-muted">{description}</p>}
  </div>
);
