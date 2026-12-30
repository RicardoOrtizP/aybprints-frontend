import axios from "axios";
import { sileo } from "sileo";
import { toast } from "@heroui/react";

type ApiErrorBody = {
  message?: unknown;
  error?: unknown;
  errors?: unknown;
  fieldErrors?: unknown;
};

const firstString = (value: unknown): string | undefined => {
  if (typeof value === "string" && value.trim()) return value;
  if (Array.isArray(value)) return firstString(value[0]);
  return undefined;
};

export const getApiErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    // Sin response no hubo respuesta red caida, backend apagado, CORS...
    if (!error.response) {
      return "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";
    }

    const data = error.response.data as ApiErrorBody | undefined;
    const message = firstString(data?.message) ?? firstString(data?.error);

    if (message) return message;

    // Sin mensaje del backend, uno generico por código HTTP
    switch (error.response.status) {
      case 400:
        return "Los datos enviados no son validos.";
      case 401:
        return "Correo o contraseña incorrectos.";
      case 403:
        return "No tienes permiso para hacer eso.";
      case 404:
        return "No se encontró lo que buscabas.";
      case 409:
        return "Ese correo ya está registrado.";
      case 422:
        return "Revisa los datos del formulario.";
      case 500:
      case 502:
      case 503:
        return "El servidor falló. Inténtalo de nuevo en un momento.";
      default:
        return "Ocurrio un error inesperado. Intentalo de nuevo.";
    }
  }

  if (error instanceof Error && error.message) return error.message;
  return "Ocurrió un error inesperado. Inténtalo de nuevo.";
};

/**
 * Errores por campo del backend -> { email: 'Ya existe', ... }.
 * Sirve para marcar el campo exacto con `setError` de react-hook-form,
 * además del toast general. Si el backend no manda errores por campo,
 * devuelve un objeto vacío.
 */
export const getApiFieldErrors = (error: unknown): Record<string, string> => {
  if (!axios.isAxiosError(error)) return {};

  const data = error.response?.data as ApiErrorBody | undefined;
  const raw = data?.errors ?? data?.fieldErrors;
  if (!raw) return {};

  // { errors: [{field: 'email', message: '...'}]}
  if (Array.isArray(raw)) {
    const out: Record<string, string> = {};
    for (const item of raw) {
      const field =
        (item as { field?: unknown })?.field ??
        (item as { path?: unknown })?.path;
      const message = firstString((item as { message?: unknown })?.message);
      if (typeof field === "string" && message) out[field] = message;
    }
    return out;
  }
  // { errors: { email: '...' } }  o  { errors: { email: ['...'] } }
  if (typeof raw === "object") {
    const out: Record<string, string> = {};
    for (const [field, value] of Object.entries(raw)) {
      const message = firstString(value);
      if (message) out[field] = message;
    }
    return out;
  }

  return {};
};

/**
 * Muestra el error del servidor como toast de sileo. Una línea en `onError`.
 *
 * El detalle importa: en un 422 el `message` del backend suele ser el
 * genérico "Revisa los datos del formulario." y el mensaje real vive en
 * `errors: { campo: mensaje }` (ej. "El nuevo total ($100.00) no puede ser
 * menor que lo ya aportado ($200.00)."). Por eso el toast muestra primero
 * ese mensaje específico y solo si no hay errores por campo usa el general.
 */

export const showApiError = (error: unknown, title: string): void => {
  const fieldErrors = getApiFieldErrors(error);
  const detail = Object.values(fieldErrors)[0];
  sileo.error({
    title,
    description: detail ?? getApiErrorMessage(error),
    position: "bottom-center",
  });
};

/**Toas de exito, para que las mutaciones no importen `sileo` directamente */
export const showApiSuccess = (title: string, description?: string): void => {
  sileo.success({ title, description });
};

// toastSpy = espía de toasts para las pruebas del sandbox: registra qué
// toasts se pidieron (tipo, título y descripción) sin necesitar el
// <Toast.Provider /> montado.
export const toastSpy = {
  calls: [] as {
    kind: "success" | "warning";
    title: string;
    description?: string;
  }[],
  reset() {
    this.calls = [];
  },
};

/** Toast de aviso (ámbar): algo salió bien pero hay algo que atender. */
export const showApiWarning = (title: string, description?: string): void => {
  toastSpy.calls.push({ kind: "warning", title, description });
  toast.warning(title, { description });
};
