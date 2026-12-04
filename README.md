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

## AcornCards Studio Pro 2.0 Capabilities

- **8 套精选绘本词卡模板 × 6 套绘本配色 = 48 种视觉组合**：含绘本邮票风、森系标本风、手账贴纸风、蒙氏三段卡、马卡龙软萌风、复古童书车票、彩虹拼读进阶、童话探险徽章；支持实时自定义教学元素开关、字号缩放与 **8 套样式全景对比墙**
- **100x 性能引擎**：192KB Tier-1 核心启蒙 IPA 词典 + O(1) 缓存（常见词查表 <3ms）+ 19.1 万全量离线 `ipa-dict` 懒加载；SQLite WAL + 64MB 页缓存；暖启动 Playwright 浏览器池 + 单页批量渲染（`/render/xhs-batch/[projectId]`）+ SHA-256 内容指纹缓存（重复导出 <5ms）
- **一鱼五吃增长与变现资料包**：一键导出小红书 3:4 组图 PNG（`1242×1656`）、**爆款封面 + 私域引流尾页**、A4 单面/正反双面闪卡 PDF、**A4 四线三格描红与图文连线练习纸 PDF**、爆款小红书笔记文案（3 套标题 + 词表 + 标签）与 **1-Click 完整 ZIP 打包下载**
- **亲子点读 & 互动闯关教室（`/projects/[id]/play`）**：内置零延迟 Web Speech 慢速拼读/标准跟读/例句朗读 + 缓存式服务器 MP3 音频包合成 + 3D 翻卡点读 + 「听音找图大闯关」奖励游戏
- **一键爆款启蒙主题库**：内置 6 大教研精选 3–6 岁主题包，`<50ms` 秒建完整项目；支持 AI 生图防限流并发队列、历史版本切换与本地自有插画上传
- **GitHub Actions CI**：每次 PR 与推送至 `main` 自动执行 Prisma schema 同步、TypeScript 类型检查、ESLint、Vitest 全套单测与 Next.js 生产构建

## Documentation

- [Design and implementation plan](docs/design_and_implementation_plan.md)