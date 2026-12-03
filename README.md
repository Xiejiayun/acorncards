# AcornCards（橡果词卡）

面向 3–6 岁学龄前与幼小衔接英语启蒙的 **Local-First AI 词卡生产工作台**。

## Quick Start

```bash
npm install
copy .env.example .env   # Windows PowerShell / CMD (or cp .env.example .env)
npm run db:push
npm run db:seed
npm run doctor
npm run dev
```

## Scripts

- `npm run dev` — 启动本地工作台（`http://localhost:3000`）
- `npm run test` — 运行 Vitest 单元与集成测试
- `npm run typecheck` — TypeScript 类型检查
- `npm run lint` — ESLint 代码检查
- `npm run build` — Next.js 生产构建
- `npm run doctor` — 检查本地目录、内置字体、SQLite/Prisma 与导出依赖状态

## Phase 1 MVP Capabilities

- **SQLite + Prisma 本地存储**与内置商用字体（`Quicksand` 单层儿童认读字形、`Charis SIL` 国际音标、`LXGW WenKai` 绘本中文）
- **离线权威 IPA 词典双校验**（`open-dict-data/ipa-dict` 12.5 万美音 + 6.5 万英音）与 100% 字母一致性自然拼读彩色拆解
- **插件化 AI 适配层**：文本 LLM（`openai-compatible` / `gemini-native` + 无 Key 离线词表回退）与插画生图（`openai-compatible` / `gemini-native` / `openai-chat-image`），支持受控并发批量生图与单卡历史版本重绘切换
- **四端复用 `<WordCardCanvas />` 组件** + **Playwright 无头导出**：一键生成小红书 `1242×1656` 3:4 高清 PNG 组图、A4 四宫格单面打印 PDF 与 A4 正反双面闪卡 PDF

## Documentation

- [Design and implementation plan](docs/design_and_implementation_plan.md)