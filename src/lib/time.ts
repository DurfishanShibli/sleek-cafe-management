export function elapsedMs(startedAt: string, until: number | string) {
  const end = typeof until === 'string' ? Date.parse(until) : until;
  // A phone clock slightly behind the server must not show a negative time.
  return Math.max(0, end - Date.parse(startedAt));
}

export function formatDuration(ms: number) {
  const total = Math.floor(ms / 1000);
  return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}
