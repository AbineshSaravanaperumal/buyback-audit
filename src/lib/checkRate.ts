const calls: Record<string, number[]> = {};

export function checkRate(userId: string, limit = 5, intervalMs = 60 * 60 * 1000): boolean {
  const now = Date.now();
  const history = (calls[userId] ?? []).filter(ts => now - ts < intervalMs);
  history.push(now);
  calls[userId] = history;
  return history.length <= limit;
}
