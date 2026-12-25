export function listView({
  count,
  error,
  loaded,
}: {
  count: number;
  error: string | null;
  loaded: boolean;
}) {
  return {
    showEmpty: loaded && count === 0,
    showSkeleton: !loaded && !error && count === 0,
  };
}
