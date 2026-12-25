import type { ItemResponse } from "@/types";

interface HomeItemsState {
  setItems: (items: ItemResponse[]) => void;
  setError: (message: string | null) => void;
}

export async function loadHomeItems(
  listItems: () => Promise<{ items: ItemResponse[] }>,
  describeError: (error: unknown) => string,
  { setItems, setError }: HomeItemsState,
) {
  try {
    const { items } = await listItems();
    setItems(items);
    // Not cleared before the request: a retry after a failed first load would pass for an empty Home.
    setError(null);
  } catch (error) {
    setError(describeError(error));
  }
}

export function isHomeEmpty({
  error,
  items,
  loading,
}: {
  error: string | null;
  items: readonly unknown[];
  loading: boolean;
}): boolean {
  return !loading && error === null && items.length === 0;
}
