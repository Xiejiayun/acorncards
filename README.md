# AcornCards（橡果词卡）

面向不同年龄和学习阶段的本地英语学习与词卡创作工作台。从亲子启蒙到校园、阅读备考、职场、旅行和自在乐学，创建适合自己的词表、设计、复习与打印材料。

## 开始使用

需要 Node.js 22+、npm，以及可供 Playwright 使用的 Chromium、Chrome 或 Edge。

首次安装（PowerShell）：

```powershell
npm ci
Copy-Item .env.example .env
$env:DATABASE_URL = 'file:../data/acorncards.db'
if (-not (Test-Path data/acorncards.db)) { New-Item -ItemType File -Path data/acorncards.db | Out-Null }
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

打开 `http://localhost:3000`。精选主题包和手动编辑无需 AI 密钥；AI 生成、插画和服务器音频需在设置中配置相应服务。浏览器点读取决于设备提供的英语语音。

**已有数据库先看 [升级、备份与恢复说明](docs/learning-profiles.md)**。本次增加 `Project.learningProfile`，提供一次性增量 SQL。不要重置数据库，不要在已升级的数据库重复执行增量 SQL。

## 学习与创作

- **6 种学习方向**：亲子启蒙、校园成长、阅读备考、职场沟通、旅行生活、自在乐学。年龄仅作参考；场景会保存到项目，决定初始卡面与生成内容的语境。
- **11 个精选主题、80 张双语词卡**：离线创建即用。未覆盖的词条保留为可编辑草稿，不会编造释义；未知主题明确提示。
- **12 种版式、8 套配色**：保留原有绘本、拼读与蒙氏卡，新增极简杂志、学霸笔记、旅行口袋卡、大字清晰卡。高对比卡固定黑白，方便阅读和打印；支持字号、例句、释义、音标与水印开关。
- **3 种学习方式**：翻卡点读、听音练习与专注复习。专注复习支持揭示答案、自评掌握、只重练待巩固词卡；进度仅保留在当前复习页面，不是长期记忆或间隔复习系统。
- **清晰可读**：全局大字阅读、键盘焦点、跳到主内容、减少动效偏好、移动端布局。
- **制作与分享**：PNG 词卡、A4 单面/双面 PDF、描红与连线练习纸、封面、学习计划尾页、按学习场景生成的分享文案和 ZIP 资料包。AI 插画支持批量队列、历史版本与本地上传。

覆盖词表需要单次确认，会移除原词卡及其关联素材。生成期间如有其他窗口保存了修改，系统会保留原词表并提示刷新核对。仅追加时无需覆盖。

更改单词后直接保存即可重新拆词并查找音标。手填音标会保留；与词典不一致时不显示「权威校验」。点击「校验音标」可用词典中查到的读音替换手填值。

## 性能与可靠性

在本地 20 项目 / 10,000 词卡 / 20,000 图片版本的合成库中，首页数据库查询中位耗时 **633.92 ms → 33.82 ms（18.75×）**，返回 JavaScript 的卡片/预览行 **10,000 → 60**。这是特定数据库工作负载的测量，不代表全平台或页面加载提升，也不承诺 1000×。

首页只查询每项目 3 张插图预览与汇总统计；完整离线词包留在服务器；编辑器按需加载面板，书架与全套预览分批展示。导出缓存覆盖保存的样式、音标状态和学习场景，并检查输出文件完整性。连续样式保存按顺序处理，替换词表在同一数据库事务中完成。

[性能基准、复现方法与限制](docs/performance.md)

## 验证命令

```powershell
$env:DATABASE_URL = 'file:../data/acorncards.db'
npm run typecheck
npm run lint
npm test
npm run build
npx tsx scripts/benchmark-dashboard.ts
```

测试会创建并清理专属测试记录，应使用开发/测试数据库。基准脚本另外创建隔离临时数据库，不操作应用数据。GitHub Actions 对 PR 与 main 执行类型、lint、测试和生产构建。

本地生产预览：`npm run build`，然后 `npm run start -- --hostname 127.0.0.1`。这是本地单用户工作台，不包含公网账户隔离、学习数据云同步或部署流程。

服务运行时，可在另一终端执行 `npx tsx scripts/smoke-browser.ts`，检查六种方向在 375/768/1440px、普通/大字阅读下的布局与浏览器错误。它不会提交表单或改动项目；设置 `SMOKE_BASE_URL` 可指定本地预览端口。

如需同时检查样式工坊，设置 `SMOKE_PROJECT_ID` 为已有非空项目的 ID，再运行同一脚本。它会在 320、375、768、1440px 和两种字号下检查预览工具栏，并在多卡项目中验证前后翻页，不修改词卡。

## 文档

- [学习场景及数据库升级](docs/learning-profiles.md)
- [性能测量](docs/performance.md)
- [最初的设计方案](docs/design_and_implementation_plan.md)
