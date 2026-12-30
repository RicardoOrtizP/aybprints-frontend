import { io, type Socket } from "socket.io-client";
import type {
  NotificationCreatedPayload,
  OrderDeliveredPayload,
} from "./types";

/**
 * getSocketOrigin = origen del socket: VITE_API_URL sin el `/api` final.
 * Ej. `http://localhost:3000/api` -> `http://localhost:3000`. El socket
 * se conecta al origen de la API, no a la ruta `/api`.
 *
 * La lectura de `import.meta.env` va con cast porque el sandbox no trae
 * los tipos de Vite (vite/client): en la app real el cast es inocuo y
 * el valor sigue siendo el de Vite.
 */
export const getSocketOrigin = (): string => {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  const apiUrl = env?.VITE_API_URL;
  const base = apiUrl?.trim() ? apiUrl : "http://localhost:3000/api";
  return base.replace(/\/api\/?$/, "").replace(/\/$/, "");
};

// Socket único del módulo (null = sin conexión) y token con el que se abrió.
let socket: Socket | null = null;
let currentToken: string | null = null;

/**
 * connectOrderSocket = conectarSocketDePedidos: abre la conexión con el
 * token de acceso (auth: { token }) y escucha `order:delivered` y, si
 * se pasa el tercer argumento, `notification:created`. Si ya hay una
 * conexión con ese token, no abre otra. Devuelve el socket.
 */
export const connectOrderSocket = (
  token: string,
  onDelivered: (payload: OrderDeliveredPayload) => void,
  onNotificationCreated?: (payload: NotificationCreatedPayload) => void,
): Socket => {
  // Misma sesión y socket vivo: no duplicar la conexión.
  if (socket && currentToken === token) return socket;
  // Token distinto o socket viejo: cerrar antes de abrir el nuevo.
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    currentToken = null;
  }
  socket = io(getSocketOrigin(), {
    auth: { token },
    // reconnection: true es el valor por defecto de socket.io; se deja
    // explícito para que quede claro que la reconexión es automática.
    reconnection: true,
  });
  socket.on("order:delivered", onDelivered);
  if (onNotificationCreated) {
    socket.on("notification:created", onNotificationCreated);
  }
  currentToken = token;
  return socket;
};

/** disconnectOrderSocket = desconectarSocketDePedidos: cierra y limpia el socket. */
export const disconnectOrderSocket = (): void => {
  if (!socket) return;
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
  currentToken = null;
};

/** isOrderSocketConnected = ¿socket conectado?: para depurar, no para la UI. */
export const isOrderSocketConnected = (): boolean => socket?.connected ?? false;
