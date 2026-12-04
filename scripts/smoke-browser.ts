import assert from "node:assert/strict";
import { launchHeadlessBrowser } from "../src/lib/export/browserPool";
import { LEARNING_PROFILES } from "../src/lib/vocab/learningProfiles";

// Read-only UI smoke check: does not submit forms or change application records.
async function main() {
  const browser = await launchHeadlessBrowser();
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3000");
    await page.getByRole("heading", { name: /每一个阶段/ }).waitFor();

    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const large of [false, true]) {
        const toggle = page.getByRole("button", { name: "大字阅读", exact: true });
        if ((await toggle.getAttribute("aria-pressed")) !== String(large)) await toggle.click();
        for (const profile of LEARNING_PROFILES) {
          await page.getByRole("button", { name: new RegExp(`^${profile.name}`) }).click();
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
          assert.equal(overflow, false, `${width}px / large=${large} / ${profile.id} must not overflow`);
        }
      }
    }

    await page.getByRole("button", { name: "新建词卡项目", exact: true }).click();
    assert.equal(await page.getByLabel("学习场景", { exact: true }).inputValue(), "lifelong");
    await page.setViewportSize({ width: 375, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
    assert.deepEqual(errors, [], "No uncaught browser errors");
    console.log("Passed: 6 learning paths × 3 widths × 2 reading sizes, profile form and browser errors.");
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
