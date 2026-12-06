export interface PublicCustomer {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
  lastOrder: any;
  ordersCount: number;
}
export interface CustomerFilters {
  search?: string;
  sortBy?: "name" | "phone" | "createdAt";
  sortOrder?: "ASC" | "DESC";
  page?: number;
  limit?: number;
}
