type RateLimitWindow = {
  minute: number[];
  day: number[];
};

const windows = new Map<string, RateLimitWindow>();

export function checkRateLimit(
  key: string,
  minuteLimit: number,
  dayLimit: number,
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  const previous = windows.get(key) ?? { minute: [], day: [] };
  const minute = previous.minute.filter((timestamp) => now - timestamp < 60_000);
  const day = previous.day.filter((timestamp) => now - timestamp < 86_400_000);

  if (minute.length >= minuteLimit) {
    const oldest = minute[0] ?? now;
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((60_000 - (now - oldest)) / 1000)),
    };
  }

  if (day.length >= dayLimit) {
    const oldest = day[0] ?? now;
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((86_400_000 - (now - oldest)) / 1000)),
    };
  }

  minute.push(now);
  day.push(now);
  windows.set(key, { minute, day });
  return { allowed: true };
}
