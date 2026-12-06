import { useEffect, useRef, useState } from "react";

export function useDebounce<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export function useDebounceValue<T>(value: T, delay = 400): T {
  // debouncedValue - valor con retraso
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    // Cada vez que 'value' se programa la actualizacion...
    const timeoutId = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    /**Y si 'value' vuelve a cambiar antes de que se cumpla el tiempo, se cancela el temporizador anterior
     * solo el último cambio, tras la pausa, llega a actualizarse
     */
    return () => window.clearTimeout(timeoutId);
  }, [value, delay]);
  return debouncedValue;
}

export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delay = 400,
): (...args: Args) => void {
  const timeoutRef = useRef<number | null>(null);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);
  return (...args: Args) => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = window.setTimeout(() => {
      callbackRef.current(...args);
    }, delay);
  };
}
