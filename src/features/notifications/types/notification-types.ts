export interface OrderDeliveredPayload {
  orderId: string;
  folio: string;
  customerName: string;
  totalCents: number;
  deliveredAt: string;
  deliveredByUserId: string;
}

export interface DeliveryNotification extends OrderDeliveredPayload {
  read: boolean;
}
