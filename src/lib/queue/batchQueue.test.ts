import { describe, expect, it } from "vitest";
import {
  runWithConcurrency,
  withExponentialBackoff,
} from "@/lib/queue/batchQueue";

describe("Bounded-Concurrency Queue & Exponential Backoff", () => {
  it("waits for async completion work before advancing to the next item", async () => {
    const events: string[] = [];
    await runWithConcurrency([1, 2], async (item) => events.push(`start ${item}`), {
      concurrency: 1,
      onItemFinish: async (_result, item) => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        events.push(`finish ${item}`);
      },
    });
    expect(events).toEqual(["start 1", "finish 1", "start 2", "finish 2"]);
  });

  it("caps active workers at configured concurrency (max 2)", async () => {
    let active = 0;
    let peakActive = 0;

    const results = await runWithConcurrency(
      [1, 2, 3, 4, 5, 6],
      async (num) => {
        active += 1;
        peakActive = Math.max(peakActive, active);
        await new Promise((r) => setTimeout(r, 15));
        active -= 1;
        return num * 10;
      },
      { concurrency: 2, retry: { maxRetries: 0 } }
    );

    expect(peakActive).toBeLessThanOrEqual(2);
    expect(results.every((r) => r.ok)).toBe(true);
    expect(results.map((r) => r.value)).toEqual([10, 20, 30, 40, 50, 60]);
  });

  it("retries transient 429 errors with exponential backoff and succeeds", async () => {
    let attempts = 0;

    const value = await withExponentialBackoff(
      async () => {
        attempts += 1;
        if (attempts < 3) {
          const err = new Error("Rate limited") as Error & { status?: number };
          err.status = 429;
          throw err;
        }
        return "ok";
      },
      { maxRetries: 3, baseDelayMs: 5 }
    );

    expect(value).toBe("ok");
    expect(attempts).toBe(3);
  });

  it("does not retry non-retryable 400 errors and isolates failures per item", async () => {
    let attemptsOnBadItem = 0;

    const results = await runWithConcurrency(
      ["good", "bad", "good2"],
      async (item) => {
        if (item === "bad") {
          attemptsOnBadItem += 1;
          const err = new Error("Bad prompt") as Error & { status?: number };
          err.status = 400;
          throw err;
        }
        return item.toUpperCase();
      },
      { concurrency: 2, retry: { maxRetries: 3, baseDelayMs: 5 } }
    );

    expect(attemptsOnBadItem).toBe(1);
    expect(results[0]).toEqual({ index: 0, ok: true, value: "GOOD" });
    expect(results[1].ok).toBe(false);
    expect(results[1].error).toContain("Bad prompt");
    expect(results[2]).toEqual({ index: 2, ok: true, value: "GOOD2" });
  });

  it("respects retryAfterMs on 429 errors and supports interItemDelayMs pacing", async () => {
    let attempts = 0;
    const retryStart = Date.now();
    const res = await withExponentialBackoff(
      async () => {
        attempts += 1;
        if (attempts === 1) {
          const err = new Error("429 Too Many Requests") as Error & {
            status?: number;
            retryAfterMs?: number;
          };
          err.status = 429;
          err.retryAfterMs = 60;
          throw err;
        }
        return "recovered";
      },
      { maxRetries: 2, baseDelayMs: 5, maxDelayMs: 500 }
    );
    expect(res).toBe("recovered");
    expect(Date.now() - retryStart).toBeGreaterThanOrEqual(45);

    const paceStart = Date.now();
    const paced = await runWithConcurrency(
      [1, 2, 3],
      async (n) => n,
      { concurrency: 1, interItemDelayMs: 25, retry: { maxRetries: 0 } }
    );
    expect(paced.every((r) => r.ok)).toBe(true);
    expect(Date.now() - paceStart).toBeGreaterThanOrEqual(40);
  });
});
