import { create } from "zustand";
import { todayInputDate, daysAgoInputDate } from "../../lib/format";
import type { Order } from "./types";

interface OrderUiState {
  ordersSearch: string;
  setOrdersSearch: (v: string) => void;
  historyStatus: string;
  setHistoryStatus: (v: string) => void;
  historyFrom: string;
  historyTo: string;
  setHistoryRange: (from: string, to: string) => void;
  kanbanSearch: string;
  setKanbanSearch: (v: string) => void;
  newOrderOpen: boolean;
  openNewOrder: () => void;
  closeNewOrder: () => void;

  orderSelected: Order | null;
  setOrderSelected: (order: Order | null) => void;
  orderAction: string;
  setOrderAction: (action: string) => void;
}

export const useOrderUiStore = create<OrderUiState>((set) => ({
  ordersSearch: "",
  setOrdersSearch: (ordersSearch) => set({ ordersSearch }),
  historyStatus: "ENTREGADO",
  setHistoryStatus: (historyStatus) => set({ historyStatus }),
  historyFrom: daysAgoInputDate(30),
  historyTo: todayInputDate(),
  setHistoryRange: (historyFrom, historyTo) => set({ historyFrom, historyTo }),
  kanbanSearch: "",
  setKanbanSearch: (kanbanSearch) => set({ kanbanSearch }),
  newOrderOpen: false,
  openNewOrder: () => set({ newOrderOpen: true }),
  closeNewOrder: () => set({ newOrderOpen: false }),
  orderSelected: null,
  orderAction: "",
  setOrderAction: (orderAction) => set({ orderAction }),
  setOrderSelected: (orderSelected) => set({ orderSelected }),
}));
