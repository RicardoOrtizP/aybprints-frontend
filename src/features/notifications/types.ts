export interface OrderDeliveredPayload {
  orderId: string; // id de la orden entregada
  folio: string; // folio, ej. PED-20261124-0001
  customerName: string; // nombre del cliente
  totalCents: number; // total del pedido, en centavos
  deliveredAt: string; // fecha/hora ISO de la entrega
  deliveredByUserId: string; // usuario que marcó la entrega
}

export interface DeliveryNotification extends OrderDeliveredPayload {
  read: boolean; // ¿Ya se marcó como leida?
}

/**
 * StockNotification = notificación persistente de faltante de stock
 * (contrato del backend: GET /notifications, solo no leídas, más
 * recientes primero, tope 50). El `message` ya viene armado del
 * servidor («Faltan N X para el pedido FOL…»): la UI lo muestra tal cual.
 */
export interface StockNotification {
  id: string; // id de la notificación
  type: "STOCK_SHORTAGE"; // tipo: faltante de stock (único por ahora)
  orderId: string; // pedido que quedó con faltante
  folio: string; // folio del pedido, ej. FOL2026000042
  productId: string; // artículo del catálogo que falta
  variantId: string | null; // variante que falta (null si no hay variantes)
  productName: string; // nombre del artículo
  variantLabel: string | null; // etiqueta de la variante (null si no hay)
  missingQuantity: number; // cuántas piezas faltan
  message: string; // mensaje listo para mostrar, armado por el backend
  isRead: boolean; // ¿ya se marcó como vista? (el GET solo trae false)
  readAt: string | null; // cuándo se marcó como vista (ISO) o null
  readByUserId: string | null; // quién la marcó como vista o null
  createdAt: string; // fecha/hora ISO en que se creó
}

/**
 * NotificationCreatedPayload = carga del evento `notification:created`
 * del socket: solo las notificaciones recién creadas. A diferencia de
 * `order:delivered`, este evento NO excluye a quien creó el pedido:
 * también le llega a él (su campana y su toast se enteran igual).
 */
export interface NotificationCreatedPayload {
  notifications: StockNotification[];
}
