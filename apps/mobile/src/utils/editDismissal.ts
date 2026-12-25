export function resolveEditDismissal({
  busy,
  dirty,
}: {
  busy: boolean;
  dirty: boolean;
}): "stay" | "confirm" | "close" {
  if (busy) {
    return "stay";
  }

  return dirty ? "confirm" : "close";
}
