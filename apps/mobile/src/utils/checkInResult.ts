export type CheckInResultView = "skeleton" | "reserved" | "result" | "empty";

export function checkInResultView(
  loading: boolean,
  hasResult: boolean,
  reservedHeight: number | null,
): CheckInResultView {
  if (loading) {
    return reservedHeight === null ? "skeleton" : "reserved";
  }
  return hasResult ? "result" : "empty";
}
