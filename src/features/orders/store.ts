import { create } from "zustand";
import { todayInputDate, daysAgoInputDate } from "../../lib/format";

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
}));
