export const SUPABASE_REQUEST_TIMEOUT_MS = 10_000;

export function createSupabaseFetchWithTimeout(
  timeoutMs: number = SUPABASE_REQUEST_TIMEOUT_MS,
): typeof fetch {
  return (input, init) => {
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    const signal = init?.signal
      ? AbortSignal.any([init.signal, timeoutSignal])
      : timeoutSignal;

    return fetch(input, { ...init, signal });
  };
}

export const supabaseAuthFetch = createSupabaseFetchWithTimeout();

export type SupabaseTimedResult<T> =
  | { status: "completed"; value: T }
  | { status: "timeout" };

export function waitForSupabase<T>(
  operation: Promise<T>,
  timeoutMs: number = SUPABASE_REQUEST_TIMEOUT_MS,
): Promise<SupabaseTimedResult<T>> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<SupabaseTimedResult<T>>((resolve) => {
    timeoutId = setTimeout(() => resolve({ status: "timeout" }), timeoutMs);
  });

  return Promise.race([
    operation.then((value) => ({ status: "completed", value }) as const),
    timeout,
  ]).finally(() => {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  });
}
