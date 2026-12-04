import { chromium, type Browser } from "playwright";

const IDLE_TIMEOUT_MS = 3 * 60 * 1000;

interface BrowserPoolState {
  browser: Browser | null;
  launching: Promise<Browser> | null;
  idleTimer: ReturnType<typeof setTimeout> | null;
}

const globalForPool = globalThis as unknown as {
  acornPlaywrightPool: BrowserPoolState | undefined;
};

const pool: BrowserPoolState = globalForPool.acornPlaywrightPool ?? {
  browser: null,
  launching: null,
  idleTimer: null,
};

if (process.env.NODE_ENV !== "production") {
  globalForPool.acornPlaywrightPool = pool;
}

export async function launchHeadlessBrowser(): Promise<Browser> {
  const candidates: Array<Parameters<typeof chromium.launch>[0]> = [
    { headless: true },
    { headless: true, channel: "chrome" },
    { headless: true, channel: "msedge" },
  ];

  const errors: string[] = [];
  for (const options of candidates) {
    try {
      return await chromium.launch(options);
    } catch (err) {
      errors.push(
        err instanceof Error ? err.message.split("\n")[0] : String(err)
      );
    }
  }

  throw new Error(
    `无法启动 Playwright Chromium（已尝试默认内核、Chrome 与 Edge）。请运行 "npx playwright install chromium"。详情: ${errors.join(" | ")}`
  );
}

function scheduleIdleShutdown() {
  if (pool.idleTimer) {
    clearTimeout(pool.idleTimer);
  }
  pool.idleTimer = setTimeout(() => {
    void closeSharedBrowser();
  }, IDLE_TIMEOUT_MS);
  if (typeof pool.idleTimer.unref === "function") {
    pool.idleTimer.unref();
  }
}

/**
 * Returns a persistent warm Chromium browser instance shared across exports,
 * eliminating ~2s cold-start latency on repeated PNG/PDF/Cover exports.
 */
export async function getSharedBrowser(): Promise<Browser> {
  if (pool.browser && pool.browser.isConnected()) {
    scheduleIdleShutdown();
    return pool.browser;
  }

  if (pool.launching) {
    const b = await pool.launching;
    scheduleIdleShutdown();
    return b;
  }

  pool.launching = launchHeadlessBrowser()
    .then((browser) => {
      pool.browser = browser;
      browser.on("disconnected", () => {
        if (pool.browser === browser) {
          pool.browser = null;
        }
      });
      scheduleIdleShutdown();
      return browser;
    })
    .finally(() => {
      pool.launching = null;
    });

  return pool.launching;
}

export async function closeSharedBrowser(): Promise<void> {
  if (pool.idleTimer) {
    clearTimeout(pool.idleTimer);
    pool.idleTimer = null;
  }
  const browser = pool.browser;
  pool.browser = null;
  if (browser && browser.isConnected()) {
    await browser.close().catch(() => {});
  }
}
