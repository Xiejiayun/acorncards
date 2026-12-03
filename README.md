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

## Documentation

- [Design and implementation plan](docs/design_and_implementation_plan.md)