export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  shouldRetry?: (error: unknown) => boolean;
}

export function isRetryableError(error: unknown): boolean {
  if (error && typeof error === "object" && "status" in error) {
    const status = (error as { status?: number }).status;
    if (status === 429 || (status !== undefined && status >= 500)) {
      return true;
    }
    if (status !== undefined && status >= 400 && status < 500) {
      return false;
    }
  }
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  return (
    message.includes("429") ||
    message.includes("rate limit") ||
    message.includes("too many requests") ||
    message.includes("timeout") ||
    message.includes("econnreset") ||
    message.includes("fetch failed")
  );
}

function getRetryAfterMs(error: unknown): number | undefined {
  if (error && typeof error === "object" && "retryAfterMs" in error) {
    const value = (error as { retryAfterMs?: unknown }).retryAfterMs;
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
      return value;
    }
  }
  return undefined;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function withExponentialBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 1000;
  const maxDelayMs = options.maxDelayMs ?? 30000;
  const shouldRetry = options.shouldRetry ?? isRetryableError;

  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= maxRetries || !shouldRetry(error)) {
        throw error;
      }
      const exponentialDelay = baseDelayMs * Math.pow(2, attempt);
      const retryAfterMs = getRetryAfterMs(error) ?? 0;
      const delay = Math.min(maxDelayMs, Math.max(exponentialDelay, retryAfterMs));
      attempt += 1;
      await sleep(delay);
    }
  }
}

export interface BatchTaskResult<T> {
  index: number;
  ok: boolean;
  value?: T;
  error?: string;
}

export async function runWithConcurrency<TInput, TOutput>(
  items: TInput[],
  worker: (item: TInput, index: number) => Promise<TOutput>,
  options: {
    concurrency?: number;
    interItemDelayMs?: number;
    retry?: RetryOptions;
    onItemStart?: (item: TInput, index: number) => void;
    onItemFinish?: (result: BatchTaskResult<TOutput>, item: TInput) => void;
  } = {}
): Promise<Array<BatchTaskResult<TOutput>>> {
  const concurrency = Math.max(1, Math.min(options.concurrency ?? 1, 3));
  const interItemDelayMs = Math.max(0, options.interItemDelayMs ?? 0);
  const results: Array<BatchTaskResult<TOutput>> = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    let handledCount = 0;
    while (true) {
      const current = nextIndex;
      if (current >= items.length) break;
      nextIndex += 1;

      if (handledCount > 0 && interItemDelayMs > 0) {
        await sleep(interItemDelayMs);
      }
      handledCount += 1;

      const item = items[current];
      options.onItemStart?.(item, current);

      try {
        const value = await withExponentialBackoff(
          () => worker(item, current),
          options.retry
        );
        const res: BatchTaskResult<TOutput> = { index: current, ok: true, value };
        results[current] = res;
        options.onItemFinish?.(res, item);
      } catch (error) {
        const res: BatchTaskResult<TOutput> = {
          index: current,
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        };
        results[current] = res;
        options.onItemFinish?.(res, item);
      }
    }
  }

  const workerCount = Math.min(concurrency, items.length);
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return results;
}
