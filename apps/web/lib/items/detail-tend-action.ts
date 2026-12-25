export type DetailTendAction = { type: "save"; tendedOn?: string } | { type: "refresh" };

export async function runDetailTendAction({
  action,
  itemId,
  refreshDetail,
  setPending,
}: {
  action: DetailTendAction;
  itemId: string;
  refreshDetail: () => Promise<boolean>;
  setPending: (pending: boolean) => void;
}): Promise<"writeFailed" | "refreshFailed" | "refreshed"> {
  setPending(true);
  try {
    if (action.type === "save") {
      try {
        const response = await fetch(`/api/v1/items/${itemId}/tend`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action.tendedOn ? { tendedOn: action.tendedOn } : {}),
        });
        if (!response.ok) {
          return "writeFailed";
        }
      } catch {
        return "writeFailed";
      }
    }

    return (await refreshDetail()) ? "refreshed" : "refreshFailed";
  } catch {
    return "refreshFailed";
  } finally {
    setPending(false);
  }
}
