import { createPortal } from "react-dom";
import { CornerDownLeft, Search, SearchX } from "lucide-react";
import { useCommandPalette } from "../hooks/useCommandPalette";
import { useNavigate } from "react-router-dom";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  COMMAND_SECTIONS,
  filterCommands,
  type Command,
} from "../types/commands";
import { useOrderUiStore } from "../../orders/store";
import { useAuthUser } from "../../auth/store/auth-store";
// CommandPaletteButton - botón buscador del navbar
// Abre la paleta al hacer clic. Debe renderizarse dentro del provedor
// (AppLayouy lo envuelve), porque use el hook useCommandPalette
export function CommandPaletteButton() {
  const { open } = useCommandPalette();

  return (
    <button
      type="button"
      onClick={open}
      aria-label="Buscar o escribir un comando"
      className="flex justify-between sm:w-sm hidden h-9 items-center gap-2 rounded-lg border dark:border-zinc-700! border-slate-200! bg-slate-100/70! dark:bg-zinc-800! px-3 text-sm text-slate-500 transition hover:bg-slate-100 sm:flex"
    >
      <Search size={15} aria-hidden="true" />
      <span className="hidden sm:inline lg:inline">
        Buscar o escribir un comando.
      </span>
      <kbd className="rounded border dark:border-zinc-600! border-slate-300! dark:bg-zinc-900! bg-white! px-1 py-0 text-xs font-semibold text-slate-500">
        ⌘K
      </kbd>
    </button>
  );
}

export function CommandPalette() {
  const user = useAuthUser();
  const openNewOrder = useOrderUiStore((s) => s.openNewOrder);
  const { isOpen, close } = useCommandPalette();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // results = resultados filtrados: comandos que coinciden con la búsqueda.
  // const results = useMemo(() => filterCommands(query), [query]);
  const results = useMemo(
    () =>
      filterCommands(query).filter(
        (command) =>
          !command.roles || (user && command.roles.includes(user.role)),
      ),
    [query, user],
  );

  // Al abrir, resetea la búsqueda y el índice activo.
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [isOpen]);

  // Autofocus: al abrir, el foco va al input para escribir sin hacer clic.
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  // Bloquea el scroll de la página mientras el modal está abierto.
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Mantiene visible el resultado activo al navegar con las flechas.
  useEffect(() => {
    document
      .querySelector('[data-command-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  // executeCommand = ejecutar comando: navega a su ruta y cierra la paleta.
  const executeCommand = (command: Command) => {
    if (command.action === "open-new-order") {
      openNewOrder();
      close();
      return;
    }
    if (command.path) {
      navigate(command.path);
    }
    close();
  };

  // onInputKeyDown = teclas dentro del input de búsqueda.
  // Mueve el índice activo (con vuelta al llegar al final), Enter ejecuta
  // el comando activo y Esc cierra la paleta.
  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((previous) =>
        results.length === 0 ? 0 : (previous + 1) % results.length,
      );
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((previous) =>
        results.length === 0
          ? 0
          : (previous - 1 + results.length) % results.length,
      );
      return;
    }
    if (event.key === "Enter") {
      const active = results[activeIndex];
      if (active) {
        executeCommand(active);
      }
      return;
    }
    if (event.key === "Escape") {
      close();
    }
  };

  // Contador de índice plano: la lista se agrupa por sección en pantalla,
  // pero la navegación con flechas usa un solo índice sobre todos los
  // resultados. Se reinicia en cada render antes de pintar la lista.
  let flatIndex = -1;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[15vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Paleta de comandos"
        >
          {/* Backdrop con blur: cierra la paleta al hacer clic fuera. */}
          {/* Va como HERMANO del panel, no como padre: si el panel vive
              dentro del backdrop, el centrado del flex no le llega y
              cualquier clic dentro del panel burbujea y cierra la paleta. */}
          <motion.div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          {/* Panel de la paleta: hijo directo del contenedor flex, por eso
              el `justify-center` sí lo centra y el `pt-[15vh]` lo baja
              desde arriba. */}
          <motion.div
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.15 }}
          >
            {/* Fila de búsqueda con autofocus. */}
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-zinc-600">
              <Search
                size={18}
                className="shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={onInputKeyDown}
                placeholder="Buscar o escribir un comando."
                aria-label="Buscar comando"
                className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
              <kbd className="shrink-0 rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-500 dark:border-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                Esc
              </kbd>
            </div>
            {/* Lista de resultados. */}
            {results.length === 0 ? (
              // Estado vacío: no hay comando que coincida con la búsqueda.
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <SearchX
                  size={24}
                  className="text-slate-400"
                  aria-hidden="true"
                />
                <p className="text-sm text-slate-600">
                  Sin resultados para «{query}»
                </p>
                <p className="text-xs text-slate-400 dark:text-zinc-500">
                  Prueba con otra palabra, por ejemplo «pedidos» o «caja»
                </p>
              </div>
            ) : (
              <ul className="max-h-80 overflow-y-auto p-2">
                {COMMAND_SECTIONS.map((section) => {
                  const sectionCommands = results.filter(
                    (command) => command.section === section,
                  );
                  if (sectionCommands.length === 0) {
                    return null;
                  }
                  return (
                    <li key={section}>
                      <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-zinc-500">
                        {section}
                      </p>
                      <ul>
                        {sectionCommands.map((command) => {
                          flatIndex += 1;
                          const index = flatIndex;
                          const isActive = index === activeIndex;
                          const Icon = command.icon;
                          return (
                            <li key={command.id}>
                              <button
                                type="button"
                                data-command-active={isActive}
                                onClick={() => executeCommand(command)}
                                onMouseEnter={() => setActiveIndex(index)}
                                className={`flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm transition ${
                                  isActive
                                    ? "bg-slate-100 dark:bg-zinc-800"
                                    : "hover:bg-slate-50 dark:hover:bg-zinc-800/60"
                                }`}
                              >
                                <Icon
                                  size={18}
                                  className="shrink-0 text-slate-500 dark:text-zinc-400"
                                  aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate font-medium text-slate-900 dark:text-zinc-100">
                                    {command.title}
                                  </span>
                                  <span className="block truncate text-xs text-slate-500 dark:text-zinc-400">
                                    {command.subtitle}
                                  </span>
                                </span>
                                {isActive && (
                                  <CornerDownLeft
                                    size={16}
                                    className="shrink-0 text-slate-400"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            )}
            {/* Footer con atajos de teclado. */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 px-4 py-2.5 text-xs text-slate-500">
              <span>
                <kbd className="rounded border border-slate3400 bg-white px-1 py-0 text-xs font-semibold text-slate-500">
                  ↑
                </kbd>
                <kbd className="rounded border border-slate-300 bg-white px-1 py-0 text-xs font-semibold text-slate-500">
                  ↓
                </kbd>{" "}
                navegar
              </span>
              <span>
                <kbd className="rounded border border-slate-300 bg-white px-1 py-0 text-xs font-semibold text-slate-500">
                  Enter
                </kbd>{" "}
                abrir
              </span>
              <span>
                <kbd className="rounded border border-slate-300 bg-white px-1 py-0 text-xs font-semibold text-slate-500">
                  Esc
                </kbd>{" "}
                cerrar
              </span>
              <span>
                <kbd className="rounded border border-slate-300 bg-white px-1 py-0 text-xs font-semibold text-slate-500">
                  ⌘K
                </kbd>{" "}
                abrir / cerrar
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
