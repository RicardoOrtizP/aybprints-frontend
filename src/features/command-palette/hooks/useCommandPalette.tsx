import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

// CommandPaletteContextValue  = valor del contexto: estado + acciones
interface CommandPaletteContextValue {
  isOpen: boolean; // ¿La paleta está abierta ahora mismo?
  open: () => void; // abrir la paleta
  close: () => void; // close - cerrar la paleta
  toggle: () => void; // toggle - abrir si está cerrada, cerrar si está abierta
}

// Contexto interno: null fuera del provider, para detectar el ma uso en el hook
const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(
  null,
);

// isTypingTarget - ¿el usuario esta escribiendo en un campo editable?
// devuelve true si el elemento con el foco es un input, textarea, select o un elemento con contentEditable.
// En ese caso Ctrl+K No abre la paleta
// para no robar el atajo mientras se escribe (por ejemplo en un formulario).
function isTypingTarget(element: Element | null): boolean {
  if (element === null) {
    return false;
  }
  if (element instanceof HTMLElement && element.isContentEditable) {
    return true;
  }
  const tag = element.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

// CommandPaleteProvider - provider de la paleta de comandos
// Envuelve el layout autenticado (AppLayout) para que el botón del Navbar
// la paleta y el atajo de teclado compartan el mismo estado abiert/cerrado
export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((previous) => !previous), []);

  // Listener global de teclado Ctrl+K / Cmd+K abre o cierra, Escape cierra.
  // Escape cierra siempre, incluso escribiendo en un campo Ctrl+K no se dispara mientras
  // se escribe en un input, textarea, select o contendEditable
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        return;
      }
      const isShortcut =
        (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
      if (!isShortcut) {
        return;
      }
      if (isTypingTarget(document.activeElement)) {
        return;
      }
      // evita que el navegador robe el atajo (por ejemplo, enfocar su barra)
      event.preventDefault();
      toggle();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close, toggle]);

  const value = useMemo(
    () => ({ isOpen, open, close, toggle }),
    [isOpen, open, close, toggle],
  );

  return (
    <CommandPaletteContext.Provider value={value}>
      {children}
    </CommandPaletteContext.Provider>
  );
}

// useCommandPalette - usarPaletaDeComandos, hook para leer el estado de la paleta y abrirla/cerrarla desde cualquier componente deltro del provider
export function useCommandPalette(): CommandPaletteContextValue {
  const context = useContext(CommandPaletteContext);
  if (context === null) {
    throw new Error(
      "useCommandPalette debe usarse dentro de <CommandPaletteProvider>.",
    );
  }
  return context;
}
