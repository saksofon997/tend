import type { ItemResponse } from "@/types";

export interface ItemModalState {
  detailItem: ItemResponse | null;
  editingItem: ItemResponse | null;
}

export type ItemModalAction =
  | { type: "open"; item: ItemResponse }
  | { type: "edit"; item: ItemResponse }
  | { type: "cancelEdit" }
  | { type: "saved"; item: ItemResponse }
  | { type: "close" }
  | { type: "deleted" };

export const closedItemModals: ItemModalState = { detailItem: null, editingItem: null };

export function itemModalReducer(state: ItemModalState, action: ItemModalAction): ItemModalState {
  switch (action.type) {
    case "open":
      return { detailItem: action.item, editingItem: null };
    case "edit":
      return { ...state, editingItem: action.item };
    case "cancelEdit":
      return { ...state, editingItem: null };
    case "saved":
      return { detailItem: action.item, editingItem: null };
    case "close":
    case "deleted":
      return closedItemModals;
  }
}
