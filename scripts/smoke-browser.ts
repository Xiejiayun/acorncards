import assert from "node:assert/strict";
import type { Page } from "playwright";
import { launchHeadlessBrowser } from "../src/lib/export/browserPool";
import { LEARNING_PROFILES } from "../src/lib/vocab/learningProfiles";

async function setReadingSize(page: Page, large: boolean) {
  const toggle = page.getByRole("button", { name: "大字阅读", exact: true });
  if ((await toggle.getAttribute("aria-pressed")) !== String(large)) await toggle.click();
  await page.locator(`[data-reading-size="${large ? "large" : "standard"}"]`).waitFor();
}

async function clippedText(card: Element) {
  await document.fonts.ready;
  const bounds = card.getBoundingClientRect();
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const outside: string[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.textContent?.trim();
    if (!text || node.parentElement?.closest('svg, [aria-hidden="true"], .truncate')) continue;
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    if (box.width && (box.left < bounds.left - 1 || box.right > bounds.right + 1 ||
        box.top < bounds.top - 1 || box.bottom > bounds.bottom + 1)) outside.push(text);
  }
  return outside;
}

async function discardFirstDraft(page: Page) {
  const discard = page.getByRole("button", { name: "放弃第 1 张修改" });
  page.once("dialog", (dialog) => dialog.type() === "confirm" && dialog.message().startsWith("放弃第 1 张词卡的未保存修改")
    ? dialog.accept() : dialog.dismiss());
  await discard.click();
  await discard.waitFor({ state: "hidden" });
}

async function checkStudio(page: Page, projectId: string) {
  await page.goto(new URL(`/projects/${encodeURIComponent(projectId)}`, page.url()).href);
  const picker = page.getByRole("combobox", { name: "选择要预览的词卡" });
  await picker.waitFor();
  const previous = page.getByRole("button", { name: "上一张词卡", exact: true });
  const next = page.getByRole("button", { name: "下一张词卡", exact: true });
  const listen = page.getByRole("button", { name: /^试听 / });
  const steps = page.getByRole("group", { name: "工坊步骤" }).getByRole("button");
  assert.equal(await steps.count(), 4);
  const accents = page.getByRole("group", { name: "发音口音" });
  assert.equal(await accents.getByRole("button", { pressed: true }).count(), 1);
  assert.equal(await accents.getByRole("button", { pressed: false }).count(), 1);
  for (const width of [320, 375, 640, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const large of [false, true]) {
      await setReadingSize(page, large);
      const context = `studio ${width}px / large=${large}`;
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, context);
      const readable = await steps.evaluateAll((buttons) => buttons.every((button) => {
        const label = button.firstElementChild;
        const icon = label?.querySelector("svg");
        return label && icon && icon.getBoundingClientRect().width >= 15 &&
          label.clientHeight <= parseFloat(getComputedStyle(label).lineHeight) + 1 &&
          button.scrollWidth <= button.clientWidth + 1;
      }));
      assert.ok(readable, `${context}: step titles should stay on one line with full-size icons`);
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
    if (name === "自由精调") {
      const preview = page.getByRole("group", { name: "当前词卡预览" });
      const titles = (await picker.locator("option").allTextContents())
        .map((text) => text.split(" · ")[0].trim());
      const longest = titles.reduce(
        (best, title, index) => title.length > titles[best].length ? index : best, 0,
      );
      await picker.selectOption(String(longest));
      const label = preview.getByText(new RegExp(`^#${String(longest + 1).padStart(2, "0")} `));
      await label.waitFor();
      assert.ok(await label.evaluate((element) => element.scrollWidth <= element.clientWidth + 1), "long preview title");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, "longest word in preview");
      const clipped = await preview.locator("[data-word-card]").evaluate(clippedText);
      assert.deepEqual(clipped, [], "preview study content should fit within the card");
    }
  }
  const cardCount = await picker.locator("option").count();
  await page.getByRole("button", { name: /画风与生图/ }).click();
  const prompts = page.getByRole("textbox", { name: /^插画提示词 #/ });
  await prompts.first().waitFor();
  assert.equal(await prompts.count(), cardCount);
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const large of [false, true]) {
      await setReadingSize(page, large);
      const context = `artwork ${width}px / large=${large}`;
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, context);
      assert.ok(await prompts.evaluateAll((fields) => fields.every((field) => {
        const box = field.getBoundingClientRect();
        return box.width > 0 && box.left >= 0 && box.right <= window.innerWidth;
      })), `${context}: prompt fields must fit`);
    }
  }
  await prompts.first().focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const upload = page.getByLabel(/^上传本地图 #1 /);
  assert.ok(await upload.evaluate((field) => field === document.activeElement));
  const redraw = page.getByRole("button", { name: "全部重绘" });
  const prompt = await prompts.first().inputValue();
  await prompts.first().fill(`${prompt} (unsaved)`);
  await page.getByText(/批量生图使用已保存的单词和提示词/).waitFor();
  assert.ok(await redraw.isDisabled());
  assert.ok(await page.getByRole("button", { name: /批量生成缺失插画/ }).isDisabled());
  assert.ok(await upload.isEnabled());
  assert.ok(await page.getByRole("button", { name: /^(单张重绘|AI 生成插画)$/ }).first().isEnabled());
  await discardFirstDraft(page);
  assert.equal(await prompts.first().inputValue(), prompt);
  assert.ok(await redraw.isEnabled());
  console.log("Passed: studio navigation and previews at 6 widths, artwork at 4 widths, both sizes, gallery, upload focus and batch draft guard.");
  await checkVocabulary(page, cardCount);
}

async function checkVocabulary(page: Page, cardCount: number) {
  await page.getByRole("button", { name: /词表与拼读/ }).click();
  await page.getByRole("textbox", { name: "学习主题描述" }).waitFor();
  await page.getByRole("spinbutton", { name: "词条数量" }).waitFor();
  await page.getByRole("textbox", { name: "快速添加单词" }).waitFor();
  const groups = page.getByRole("group", { name: /^词卡 .+（第 \d+ 张）$/ });
  assert.equal(await groups.count(), cardCount);
  const fields = groups.getByRole("textbox");
  assert.equal(await fields.count(), cardCount * 7);
  assert.ok(await fields.evaluateAll((inputs) => inputs.every((input) =>
    input instanceof HTMLInputElement && input.labels?.length === 1 && input.labels[0].control === input,
  )), "every vocabulary input must have its own label");
  const first = groups.first();
  await first.getByText("英文单词", { exact: true }).click();
  assert.ok(await first.getByLabel("英文单词", { exact: true }).evaluate((field) => field === document.activeElement));
  await first.getByRole("button", { name: /^保存词卡 .+（第 1 张）$/ }).waitFor();
  await page.getByRole("button", { name: "粘贴自定义词表" }).click();
  await page.getByRole("textbox", { name: /^输入英文单词/ }).waitFor();
  console.log("Passed: vocabulary controls, per-card labels and click-to-focus.");

  const meaning = first.getByLabel("中文释义", { exact: true });
  await meaning.fill(`${await meaning.inputValue()} (unsaved)`);
  await page.getByRole("button", { name: "放弃第 1 张修改" }).waitFor();
  assert.equal(await page.getByRole("link", { name: "开始学习与复习" }).count(), 0);
  await page.getByRole("button", { name: /打印与分享/ }).click();
  await page.getByText(/请先保存或放弃词卡修改/).waitFor();
  const bundle = page.getByRole("button", { name: /一键导出完整资料包/ });
  assert.equal(await bundle.count(), 0);
  assert.equal(await page.getByRole("button", { name: /批量合成离线 MP3/ }).count(), 0);
  await discardFirstDraft(page);
  await bundle.waitFor();
  console.log("Passed: draft blocks stale study, print and audio actions until discarded.");

  const sheets = page.locator("[data-cover-card]");
  assert.equal(await sheets.count(), 2);
  for (const width of [320, 375, 640, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const large of [false, true]) {
      await setReadingSize(page, large);
      const context = `print previews ${width}px / large=${large}`;
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, context);
      for (const sheet of await sheets.all()) {
        assert.deepEqual(await sheet.evaluate(clippedText), [], `${context}: ${await sheet.getAttribute("data-cover-card")}`);
      }
    }
  }
  console.log("Passed: cover and learning plan text at 6 widths and both reading sizes.");
}

async function checkStudyProgress(page: Page) {
  await page.getByRole("link", { name: "开始学习与复习" }).click();
  const modes = page.getByRole("group", { name: "学习模式" });
  const review = modes.getByRole("button", { name: "专注复习" });
  const flashcards = modes.getByRole("button", { name: "翻卡点读" });
  const quiz = modes.getByRole("button", { name: "听音找图闯关" });
  const session = page.getByRole("region", { name: "专注复习" });
  await review.click();
  const word = await session.getByRole("heading").innerText();
  await session.getByRole("button", { name: /^查看 .+ 的答案$/ }).click();
  await session.getByRole("button", { name: /再练习 1/ }).click();
  await session.locator('progress[value="1"]').waitFor();
  await flashcards.click();
  await session.waitFor({ state: "detached" });
  if (await quiz.isEnabled()) {
    await quiz.click();
    const options = page.getByRole("group", { name: "听音选项" });
    await options.waitFor();
    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const large of [false, true]) {
        await setReadingSize(page, large);
        const context = `quiz ${width}px / large=${large}`;
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, context);
        const clipped = await options.getByRole("button").evaluateAll((choices) =>
          choices.filter((choice) => choice.scrollWidth > choice.clientWidth + 1).length,
        );
        assert.equal(clipped, 0, `${context}: choices must fit their buttons`);
      }
    }
    await options.getByRole("button", { name: word, exact: true }).click();
    await page.getByText(/答对啦/).waitFor();
    await flashcards.click();
    await quiz.click();
    await page.getByText(/^进度：2 \//).waitFor();
    await page.getByText("🌰 1 颗", { exact: true }).waitFor();
  }
  await review.click();
  await session.locator('progress[value="1"]').waitFor();
  console.log("Passed: in-page learning progress across mode changes.");
}

// Read-only UI smoke check: does not submit forms or change application records.
async function main() {
  const browser = await launchHeadlessBrowser();
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/api/**", (route) => {
      const method = route.request().method();
      if (["GET", "HEAD"].includes(method)) return route.continue();
      errors.push(`Read-only smoke blocked an unexpected ${method} request`);
      return route.abort();
    });
    await page.goto(process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3000");
    await page.getByRole("heading", { name: /每一个阶段/ }).waitFor();
    const hasTabIcon = await page.evaluate(async () => {
      const icon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
      if (!icon) return false;
      const image = new Image();
      image.src = icon.href;
      await image.decode();
      return image.naturalWidth > 0;
    });
    assert.ok(hasTabIcon, "The dashboard must declare a working browser tab icon");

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
    if (process.env.SMOKE_PROJECT_ID) {
      await checkStudio(page, process.env.SMOKE_PROJECT_ID);
      await checkStudyProgress(page);
    }
    assert.deepEqual(errors, [], "No uncaught browser errors");
    console.log("Passed: 6 learning paths × 3 widths × 2 reading sizes, profile form and browser errors.");
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
