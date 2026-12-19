import assert from "node:assert/strict";
import type { Page } from "playwright";
import { launchHeadlessBrowser } from "../src/lib/export/browserPool";
import { LEARNING_PROFILES } from "../src/lib/vocab/learningProfiles";

async function setReadingSize(page: Page, large: boolean) {
  const toggle = page.getByRole("button", { name: "大字阅读", exact: true });
  if ((await toggle.getAttribute("aria-pressed")) !== String(large)) await toggle.click();
  await page.locator(`[data-reading-size="${large ? "large" : "standard"}"]`).waitFor();
}

async function checkStudio(page: Page, projectId: string) {
  await page.goto(new URL(`/projects/${encodeURIComponent(projectId)}`, page.url()).href);
  const picker = page.getByRole("combobox", { name: "选择要预览的词卡" });
  await picker.waitFor();
  const previous = page.getByRole("button", { name: "上一张词卡", exact: true });
  const next = page.getByRole("button", { name: "下一张词卡", exact: true });
  const listen = page.getByRole("button", { name: /^试听 / });
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const large of [false, true]) {
      await setReadingSize(page, large);
      const context = `studio ${width}px / large=${large}`;
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, context);
      for (const control of [previous, picker, next, listen]) {
        const box = await control.boundingBox();
        assert.ok(box && box.width > 0 && box.x >= 0 && box.x + box.width <= width, `${context}: ${control}`);
      }
    }
  }
  if (await picker.locator("option").count() > 1) {
    await next.click();
    await picker.locator('option[value="1"]:checked').waitFor({ state: "attached" });
    await previous.click();
    await picker.locator('option[value="0"]:checked').waitFor({ state: "attached" });
  }
  await page.setViewportSize({ width: 320, height: 844 });
  await page.getByRole("button", { name: /展开预览全套/ }).click();
  await page.getByRole("button", { name: /收起全套词卡画廊/ }).waitFor();
  for (const name of ["适龄 10 方案", "自由精调", "全版式对比"]) {
    await page.getByRole("tab", { name }).click();
    await page.getByRole("tab", { name, selected: true }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, name);
  }
  console.log("Passed: studio preview controls at 4 widths × 2 reading sizes and all three views with gallery.");
}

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
        await setReadingSize(page, large);
        for (const profile of LEARNING_PROFILES) {
          const direction = page.getByRole("button", {
            name: `${profile.name} ${profile.ageRange}`,
            exact: true,
          });
          await direction.click();
          await page.getByText(`「${profile.name}」专属 10 款候选词卡方案`, { exact: true }).waitFor();
          assert.equal(await direction.getAttribute("aria-pressed"), "true");
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
          assert.equal(overflow, false, `${width}px / large=${large} / ${profile.id} must not overflow`);
        }
      }
    }

    await page.getByRole("button", { name: "新建自定义词卡项目", exact: true }).click();
    assert.equal(await page.getByLabel("学习场景", { exact: true }).inputValue(), "lifelong");
    await page.setViewportSize({ width: 375, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
    if (process.env.SMOKE_PROJECT_ID) await checkStudio(page, process.env.SMOKE_PROJECT_ID);
    assert.deepEqual(errors, [], "No uncaught browser errors");
    console.log("Passed: 6 learning paths × 3 widths × 2 reading sizes, profile form and browser errors.");
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
