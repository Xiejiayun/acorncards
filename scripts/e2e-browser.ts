import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { inflateRawSync } from "node:zlib";
import { PrismaClient } from "@prisma/client";
import type { Page } from "playwright";
import { launchHeadlessBrowser } from "../src/lib/export/browserPool";
import { DATA_DIR, EXPORTS_DATA_DIR, PROJECTS_DATA_DIR } from "../src/lib/paths";

const title = `e2e-${randomUUID().replaceAll("-", "")}`;
const meaning = "青梨（手动编辑）";

function checkBundle(zip: Buffer) {
  const end = zip.length - 22;
  assert.equal(zip.readUInt32LE(end), 0x06054b50);
  const files = new Map<string, Buffer>();
  let offset = zip.readUInt32LE(end + 16);
  while (offset < end) {
    assert.equal(zip.readUInt32LE(offset), 0x02014b50);
    const nameLength = zip.readUInt16LE(offset + 28);
    const name = zip.toString("utf8", offset + 46, offset + 46 + nameLength);
    const local = zip.readUInt32LE(offset + 42);
    assert.equal(zip.readUInt32LE(local), 0x04034b50, name);
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = zip.subarray(start, start + zip.readUInt32LE(offset + 20));
    const contents = zip.readUInt16LE(offset + 10) === 8 ? inflateRawSync(data) : data;
    assert.equal(contents.length, zip.readUInt32LE(offset + 24), name);
    assert.ok(!files.has(name), `Duplicate ZIP entry: ${name}`);
    files.set(name, contents);
    offset += 46 + nameLength + zip.readUInt16LE(offset + 30) + zip.readUInt16LE(offset + 32);
  }
  assert.equal(offset, end);
  assert.equal(files.size, zip.readUInt16LE(end + 10));
  const names = [...files.keys()];
  assert.equal(names.filter((name) => name.endsWith(".png")).length, 4);
  assert.equal(names.filter((name) => name.endsWith(".pdf")).length, 3);
  assert.ok(names.some((name) => name.endsWith("/01-pear.png")));
  assert.ok(names.some((name) => name.endsWith("/02-apple.png")));
  for (const [name, data] of files) {
    if (name.endsWith(".png")) assert.equal(data.toString("hex", 0, 8), "89504e470d0a1a0a", name);
    if (name.endsWith(".pdf")) assert.equal(data.toString("ascii", 0, 5), "%PDF-", name);
  }
  assert.ok(names.some((name) => name.endsWith(".txt") && files.get(name)?.includes(meaning)));
}

async function confirmReplacement(page: Page, projectId: string, count: number) {
  await page.getByRole("button", { name: "粘贴自定义词表" }).click();
  const words = page.getByLabel(/输入英文单词/);
  await words.fill("water");
  const replace = page.getByRole("checkbox", { name: "覆盖当前已有词表" });
  await replace.check();
  page.once("dialog", (dialog) => dialog.type() === "confirm" && dialog.message().startsWith(`覆盖现有的 ${count} 张词卡`)
    ? dialog.accept() : dialog.dismiss());
  const [response] = await Promise.all([
    page.waitForResponse(`**/api/projects/${projectId}/generate-vocab`),
    page.getByRole("button", { name: "生成词表并自动校验音标" }).click(),
  ]);
  return { response, words, replace };
}

async function saveReorderedDraft(page: Page, projectId: string) {
  const other = await page.context().newPage();
  const errors: string[] = [];
  other.on("pageerror", (error) => errors.push(error.message));
  other.on("response", (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  try {
    await other.goto(`/projects/${projectId}`, { waitUntil: "networkidle" });
    await other.getByRole("button", { name: /词表与拼读/ }).click();
    const group = { name: "词卡 pear（第 2 张）" };
    const secondPear = other.getByRole("group", group);
    const partOfSpeech = "n. (fruit)";
    await secondPear.getByLabel("词性").fill(partOfSpeech);

    const pear = page.getByRole("group", group);
    await pear.getByLabel("中文释义").fill(meaning);
    await pear.getByRole("button", { name: /上移词卡/ }).click();
    await page.getByRole("button", { name: "保存第 1 张修改" }).click();
    await page.getByText(/已保存词卡「pear」/).waitFor();

    const save = other.getByRole("button", { name: "保存第 2 张修改" });
    const cardUrl = "**/api/cards/*";
    const release = Promise.withResolvers<void>();
    await other.route(cardUrl, async (route) => {
      await release.promise;
      await route.continue();
    }, { times: 1 });
    await Promise.all([other.waitForRequest(cardUrl), save.click()]);
    const draft = secondPear.getByLabel("中文释义");
    const unsaved = "另一窗口的草稿";
    await draft.fill(unsaved);
    release.resolve();
    await other.getByText(/已保存词卡「pear」/).waitFor();
    const [conflict] = await Promise.all([other.waitForResponse(cardUrl), save.click()]);
    assert.equal(conflict.status(), 409, "Stale edits must not overwrite the saved meaning");
    await other.getByRole("alert").filter({ hasText: /复制.*刷新/ }).waitFor();
    assert.equal(await draft.inputValue(), unsaved);

    const { response: replacement, words, replace } = await confirmReplacement(other, projectId, 2);
    assert.equal(replacement.status(), 409, "A stale tab must not replace the whole deck either");
    await other.getByRole("alert").filter({ hasText: /未覆盖任何词卡/ }).waitFor();
    assert.equal(await replace.isChecked(), false);
    assert.equal(await words.inputValue(), "water");
    assert.equal(await draft.inputValue(), unsaved);
    const saved = await page.request.get(`/api/projects/${projectId}`);
    assert.equal(saved.status(), 200);
    const [first] = (await saved.json()).project.cards;
    assert.deepEqual([first.word, first.meaningZh, first.partOfSpeech], ["pear", meaning, partOfSpeech]);
    assert.deepEqual(errors, [`409 ${conflict.url()}`, `409 ${replacement.url()}`]);
  } finally {
    await other.close();
  }
  console.log("Passed: a second tab kept its draft without overwriting the saved meaning or replacing the deck.");
}

async function selectArtwork(page: Page) {
  const other = await page.context().newPage();
  const errors: string[] = [];
  other.on("pageerror", (error) => errors.push(error.message));
  const conflict = async (url: string, action: () => Promise<void>) => {
    const [response] = await Promise.all([other.waitForResponse(url), action()]);
    assert.equal(response.status(), 409, url);
    await other.getByRole("alert").filter({ hasText: "已变化" }).waitFor();
  };
  try {
    await other.goto(page.url(), { waitUntil: "networkidle" });
    await other.getByRole("button", { name: /画风与生图/ }).click();
    const oldSelection = other.getByRole("button", { name: "#1 pear 插画版本 v2", pressed: true });
    await oldSelection.waitFor();
    await page.getByRole("button", { name: "#1 pear 插画版本 v1" }).click();
    await page.getByRole("button", { name: "#1 pear 插画版本 v1", pressed: true }).waitFor();
    await conflict("**/api/cards/*", () => oldSelection.click());
    const buffer = await oldSelection.screenshot();
    await conflict("**/api/cards/*/upload-image", () => other.getByLabel("上传本地图 #1 pear")
      .setInputFiles({ name: "stale.png", mimeType: "image/png", buffer }));
    await conflict("**/api/projects/*/generate-images", () => other.getByRole("button", { name: "全部重绘" }).click());
    const prompt = other.getByLabel("插画提示词 #1 pear");
    await prompt.fill("draft pear");
    await conflict("**/api/cards/*/generate-image", () => other.getByRole("button", { name: "单张重绘" }).click());
    assert.equal(await prompt.inputValue(), "draft pear");
    assert.deepEqual(errors, []);
  } finally {
    await other.close();
  }
  console.log("Passed: stale selection, upload, batch and single generation rejected without losing the prompt draft.");
}

async function chooseCardBackground(page: Page, projectId: string) {
  const picker = page.getByRole("group", { name: "词卡背景" });
  await picker.getByRole("button", { name: "版式默认", pressed: true }).waitFor();
  const previews = picker.locator("img");
  await picker.scrollIntoViewIfNeeded();
  assert.equal(await previews.count(), 3);
  await previews.evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map((image) => image.decode())));

  for (const name of ["晴空纸鸢", "版式默认", "橡果林间"]) {
    const [response] = await Promise.all([
      page.waitForResponse((res) => res.request().method() === "PATCH" && new URL(res.url()).pathname === `/api/projects/${projectId}`),
      picker.getByRole("button", { name }).click(),
    ]);
    assert.equal(response.status(), 200);
    await picker.getByRole("button", { name, pressed: true }).waitFor();
    if (name === "版式默认") assert.equal(await page.locator("[data-card-background]").count(), 0);
  }
  await page.reload();
  await picker.getByRole("button", { name: "橡果林间", pressed: true }).waitFor();
  await page.getByRole("tab", { name: "自由精调" }).click();
  const preview = page.getByRole("group", { name: "当前词卡预览" });
  const background = preview.locator('img[data-card-background="acorn-grove"]');
  await background.scrollIntoViewIfNeeded();
  await background.evaluate((image: HTMLImageElement) => image.decode());
  assert.equal(await preview.getByRole("img", { name: "pear" }).count(), 1);
}

async function createDeck(page: Page) {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "新建自定义词卡项目" }).click();
  assert.equal(await page.getByLabel("词卡品牌水印").inputValue(), title, "Not the isolated database");
  await page.getByLabel("项目名称").fill(title);
  await page.getByLabel("学习主题（用于生成词表）").fill("水果");
  const [created] = await Promise.all([
    page.waitForResponse("**/api/projects"),
    page.getByRole("button", { name: "创建并进入工作台" }).click(),
  ]);
  assert.equal(created.status(), 201);
  const { project } = await created.json();
  assert.equal(project.slug, title);
  await page.waitForURL(`/projects/${project.id}`);
  const input = page.getByLabel("快速添加单词");
  const cardsUrl = `**/api/projects/${project.id}/cards`;
  const release = Promise.withResolvers<void>();
  await page.route(cardsUrl, async (route) => {
    await release.promise;
    await route.continue();
  }, { times: 1 });
  await input.fill("apple");
  await Promise.all([page.waitForRequest(cardsUrl), input.press("Enter")]);
  await input.fill("pear");
  release.resolve();
  await page.getByRole("group", { name: "词卡 apple（第 1 张）" }).waitFor();
  assert.equal(await input.inputValue(), "pear", "A slow add must not erase the next word");
  await input.press("Enter");
  await page.getByRole("group", { name: "词卡 pear（第 2 张）" }).waitFor();
  assert.equal(await input.inputValue(), "");
  await saveReorderedDraft(page, project.id);
  await page.getByRole("button", { name: "英音 UK" }).click();
  await page.getByRole("button", { name: "英音 UK", pressed: true }).waitFor();
  await page.getByRole("button", { name: /画风与生图/ }).click();
  const upload = page.getByLabel("上传本地图 #1 pear");
  for (const version of [1, 2]) {
    const buffer = await page.getByRole("heading", { name: version === 1 ? /pear/ : /apple/ }).screenshot();
    await upload.setInputFiles({ name: `art-${version}.png`, mimeType: "image/png", buffer });
    await page.getByRole("button", { name: `#1 pear 插画版本 v${version}`, pressed: true }).waitFor();
  }
  await selectArtwork(page);
  await page.reload();
  await page.getByRole("button", { name: "英音 UK", pressed: true }).waitFor();
  await chooseCardBackground(page, project.id);
  await page.getByRole("link", { name: "开始学习与复习" }).click();
  await page.getByRole("button", { name: "翻卡点读" }).click();
  await page.locator('[data-word-card] img[data-card-background="acorn-grove"]').waitFor();
  await page.getByRole("button", { name: "专注复习" }).click();
  await page.getByRole("button", { name: "查看 pear 的答案" }).click();
  await page.getByRole("region", { name: "专注复习" }).getByText(meaning).waitFor();
  await page.getByRole("link", { name: "返回编辑" }).click();
  console.log("Passed: custom deck, reordered draft, saved edits, accent, uploads, history selection and review.");
  return project.id as string;
}

async function checkDownloadLayout(page: Page) {
  const result = page.getByRole("region", { name: "上次导出文件" });
  const initial = page.viewportSize();
  assert.ok(initial);
  for (const large of [true, false]) {
    await page.getByRole("button", { name: "大字阅读", pressed: !large }).click();
    await page.locator(`[data-reading-size="${large ? "large" : "standard"}"]`).waitFor();
    for (const width of [320, 375, 640, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: initial.height });
      const layout = await result.evaluate(async (region) => {
        await document.fonts.ready;
        await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        const bounds = region.getBoundingClientRect();
        const fits = Array.from(region.querySelectorAll("span, a")).every((element) => {
          const box = element.getBoundingClientRect();
          return box.left >= bounds.left - 1 && box.right <= bounds.right + 1 &&
            element.scrollWidth <= element.clientWidth + 1;
        });
        const links = Array.from(region.querySelectorAll("a[download]"));
        return {
          documentWidth: document.documentElement.scrollWidth,
          fits,
          fullIcons: links.length > 0 && links.every((link) =>
            (link.querySelector("svg")?.getBoundingClientRect().width ?? 0) >= 14),
        };
      });
      assert.deepEqual(layout, { documentWidth: width, fits: true, fullIcons: true }, `Downloads at ${width}px, large=${large}`);
    }
  }
  await page.setViewportSize(initial);
}

async function exportDeck(page: Page, projectId: string) {
  const share = page.getByRole("button", { name: /打印与分享/ });
  const artwork = page.getByRole("button", { name: /画风与生图/ });
  const endpoint = `**/api/projects/${projectId}/export`;
  const release = Promise.withResolvers<void>();
  await page.route(endpoint, async (route) => {
    await release.promise;
    await route.continue();
  }, { times: 1 });
  await share.click();
  await Promise.all([
    page.waitForRequest(endpoint),
    page.getByRole("button", { name: /一键导出完整资料包/ }).click(),
  ]);
  await artwork.click();
  await page.getByLabel("上传本地图 #1 pear").waitFor({ state: "attached" });
  const completed = page.waitForResponse(endpoint, { timeout: 120_000 });
  release.resolve();
  const response = await completed;
  assert.equal(response.status(), 200);
  const { result } = await response.json();
  await share.click();
  const link = page.getByRole("link", { name: /\.zip/ });
  await link.waitFor({ timeout: 10_000 });
  assert.equal(await link.getAttribute("href"), result.files[0].url);
  await artwork.click();
  await share.click();
  assert.equal(await link.getAttribute("href"), result.files[0].url);
  assert.equal(await page.getByText(/^本地路径：/).textContent(), `本地路径：${result.outputDir}`);
  assert.ok((await link.textContent())?.includes(result.files[0].name));
  await checkDownloadLayout(page);
  const [download] = await Promise.all([page.waitForEvent("download"), link.click()]);
  assert.equal(download.suggestedFilename(), result.files[0].name);
  checkBundle(fs.readFileSync(await download.path()));
  console.log("Passed: ZIP completed off-panel and remained downloadable with ordered PNGs, covers, PDFs and saved text.");

  const png = page.getByRole("button", { name: /小红书 3:4 PNG/ });
  await page.route(endpoint, (route) => route.abort("failed"), { times: 1 });
  await png.click();
  const error = page.getByRole("alert").filter({ hasText: "导出失败" });
  await error.waitFor();
  await artwork.click();
  await share.click();
  await error.waitFor();
  assert.equal(await link.getAttribute("href"), result.files[0].url);
  await png.click();
  await page.getByRole("link", { name: /01-pear\.png/ }).waitFor();
  await page.getByRole("link", { name: /02-apple\.png/ }).waitFor();
  assert.equal(await link.count(), 0);
  assert.equal(await error.count(), 0);
  await checkDownloadLayout(page);
  console.log("Passed: ZIP and PNG downloads, icons and local paths fit at 6 widths and both reading sizes.");
  console.log("Passed: simulated network failure preserved the last download; retry replaced it and cleared the error.");
}

async function deleteDeck(page: Page, name: string) {
  const remove = page.getByRole("button", { name: `删除 ${name}`, exact: true });
  page.once("dialog", (dialog) => dialog.type() === "confirm" && dialog.message().includes(`「${name}」`)
    ? dialog.accept() : dialog.dismiss());
  await remove.click();
  await remove.waitFor({ state: "hidden" });
}

async function checkCopy(page: Page, id: string) {
  await page.getByRole("link", { name: "返回学习工坊" }).click();
  const [response] = await Promise.all([
    page.waitForResponse(`**/api/projects/${id}/duplicate`),
    page.getByRole("button", { name: `复制 ${title}`, exact: true }).click(),
  ]);
  assert.equal(response.status(), 201);
  const { project } = await response.json();
  assert.equal(project.slug, `${title}-copy`);
  const copy = page.getByRole("link", { name: `${title} (副本)`, exact: true });
  await copy.waitFor();
  await deleteDeck(page, title);
  await page.reload();
  assert.equal((await page.request.get(`/api/projects/${id}`)).status(), 404);
  await copy.click();
  await page.getByRole("button", { name: "英音 UK", pressed: true }).waitFor();
  await page.getByRole("button", { name: "橡果林间", pressed: true }).waitFor();
  await page.getByRole("button", { name: /画风与生图/ }).click();
  const selected = page.getByRole("button", { name: "#1 pear 插画版本 v1", pressed: true });
  await selected.waitFor();
  await selected.locator("img").evaluate((image: HTMLImageElement) => image.decode());
  await page.getByRole("button", { name: "#1 pear 插画版本 v2", pressed: false }).waitFor();
  console.log("Passed: duplicate retained artwork, background and accent after original deletion and reload.");
  return project.id as string;
}

async function checkRenderPages(page: Page) {
  const created = await page.request.post("/api/projects/from-pack", { data: { packId: "everyday-joy" } });
  assert.equal(created.status(), 201);
  const { project } = await created.json();
  assert.equal(project.watermarkText, title);
  const endpoint = `/api/projects/${project.id}`;
  const source = await page.request.get(endpoint);
  assert.equal(source.status(), 200);
  const { project: { cards } } = await source.json();
  assert.ok(cards.length > 4, "Need multiple printed sheets");
  const sheets = Math.ceil(cards.length / 4);
  const duplex = `pdf/${project.id}?mode=duplex&template=editorial&background=shell-bay`;
  const views = [
    [`xhs/${cards[0].id}`, "xhs-card-root", "[data-word-card]", 1],
    [`pdf/${project.id}`, "pdf-sheets-root", "> section", sheets],
    [duplex, "pdf-sheets-root", "> section", sheets * 2],
    [`xhs-batch/${project.id}`, "xhs-batch-root", "[data-batch-card-id]", cards.length],
    [`cover/${project.id}`, "cover-batch-root", "[data-cover-card]", 2],
    [`worksheet/${project.id}`, "worksheet-root", "> section", Math.ceil(cards.length / 6) + 1],
  ] as const;

  await page.setViewportSize({ width: 320, height: 844 });
  const network = await page.context().newCDPSession(page);
  try {
    await network.send("Network.emulateNetworkConditionsByRule", {
      matchedNetworkConditions: [{
        urlPattern: `${new URL(page.url()).origin}/render/*`,
        latency: 20, downloadThroughput: 187_500, uploadThroughput: -1,
      }],
    });
    for (let pass = 0; pass < 2; pass++) {
      for (const [route, root, items, count] of views) {
        const response = await page.goto(`/render/${route}`, { waitUntil: "networkidle" });
        assert.equal(response?.status(), 200, route);
        assert.ok((await response.text()).includes(`id="${root}"`), `Missing server-rendered ${root}`);
        assert.equal(await page.locator(`#${root} ${items}`).count(), count, route);
        if (route === duplex) {
          const backgrounds = page.locator('img[data-card-background="shell-bay"]');
          assert.equal(await backgrounds.count(), cards.length * 2, route);
          await backgrounds.evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map((image) => image.decode())));
        } else {
          assert.equal(await page.locator("[data-card-background]").count(), 0, route);
        }
      }
    }
  } finally {
    await network.detach();
  }
  await page.goto(`/projects/${project.id}`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /词表与拼读/ }).click();
  await page.getByLabel("中文释义").first().fill("确认放弃的本地草稿");
  const { response, words, replace } = await confirmReplacement(page, project.id, cards.length);
  assert.equal(response.status(), 200);
  await page.getByRole("group", { name: "词卡 water（第 1 张）" }).waitFor();
  assert.equal(await page.getByLabel("英文单词", { exact: true }).count(), 1);
  assert.equal(await replace.isChecked(), false);
  assert.equal(await words.inputValue(), "");
  assert.equal((await page.request.delete(endpoint)).status(), 200);
  console.log("Passed: confirming the current deck replaced it once and returned to append mode.");
}

async function exercise(baseURL: string) {
  const browser = await launchHeadlessBrowser();
  try {
    const context = await browser.newContext({ baseURL, reducedMotion: "reduce", viewport: { width: 375, height: 844 } });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
    page.on("response", (response) => {
      if (!response.ok() && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    const id = await createDeck(page);
    await exportDeck(page, id);
    const copyId = await checkCopy(page, id);
    execFileSync(process.execPath, ["--import", "tsx", "scripts/smoke-browser.ts"], {
      env: { ...process.env, SMOKE_BASE_URL: baseURL, SMOKE_PROJECT_ID: copyId },
      stdio: "inherit", windowsHide: true, timeout: 180_000,
    });
    await page.getByRole("link", { name: "返回学习工坊" }).click();
    await deleteDeck(page, `${title} (副本)`);
    await checkRenderPages(page);
    assert.deepEqual(await (await page.request.get("/api/projects")).json(), { projects: [] });
    assert.deepEqual(errors, [], "No browser errors or failed responses");
    console.log("Passed: six server-rendered views and their hydrated contents on a throttled connection.");
  } finally {
    await browser.close();
  }
}

async function runServer(env: NodeJS.ProcessEnv) {
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "0"], {
    env, windowsHide: true, stdio: ["ignore", "pipe", "inherit"],
  });
  const stopped = once(server, "close");
  const deadline = setTimeout(() => server.kill(), 30_000);
  try {
    let baseURL: string | undefined;
    for await (const line of createInterface({ input: server.stdout })) {
      baseURL = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
      if (baseURL) break;
    }
    assert.ok(baseURL, "Next did not start. Run npm run build first.");
    clearTimeout(deadline);
    server.stdout.resume();
    await exercise(baseURL);
  } finally {
    clearTimeout(deadline);
    server.kill();
    await stopped;
  }
}

async function main() {
  assert.ok(fs.existsSync(".next/BUILD_ID"), "Run npm run build before npm run test:e2e");
  const temporary = path.join(DATA_DIR, "tmp");
  fs.mkdirSync(temporary, { recursive: true });
  const directory = fs.mkdtempSync(path.join(temporary, "e2e-"));
  const created = [{ root: temporary, directory }];
  try {
    for (const root of [PROJECTS_DATA_DIR, EXPORTS_DATA_DIR]) {
      fs.mkdirSync(root, { recursive: true });
      for (const slug of [title, `${title}-copy`]) {
        const directory = path.join(root, slug);
        fs.mkdirSync(directory);
        created.push({ root, directory });
      }
    }
    const database = path.join(directory, "e2e.db");
    fs.writeFileSync(database, "", { flag: "wx" });
    const databaseUrl = `file:${path.relative(path.resolve("prisma"), database).replaceAll("\\", "/")}`;
    const env = {
      ...process.env, DATABASE_URL: databaseUrl, NEXT_TELEMETRY_DISABLED: "1",
      OPENAI_API_KEY: "", GEMINI_API_KEY: "", OPENAI_BASE_URL: "http://127.0.0.1:1",
    };
    execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "db", "push", "--skip-generate"], {
      env, windowsHide: true,
    });
    const client = new PrismaClient({ datasourceUrl: databaseUrl });
    try {
      await client.appSetting.create({ data: { key: "defaultWatermark", value: title } });
    } finally {
      await client.$disconnect();
    }
    await runServer(env);
  } finally {
    for (const { root, directory } of created.reverse()) {
      assert.ok(path.basename(directory).startsWith("e2e-"));
      assert.equal(fs.realpathSync(directory), path.join(fs.realpathSync(root), path.basename(directory)));
      fs.rmSync(directory, { recursive: true, maxRetries: 3 });
    }
  }
  console.log("Passed: editor-to-download E2E and test data cleanup.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
