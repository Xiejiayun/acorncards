# 学习场景与已有数据库升级

平台提供亲子启蒙、校园成长、阅读备考、职场沟通、旅行生活和自在乐学六种学习场景。年龄标签仅供参考，不限制使用者年龄，也不代表正式的语言能力测评。每个新项目保存自己的场景；生成词表会采用相应的语气、语境和难度，初始卡面也随场景调整。复制项目会保留场景和卡面。

内置 11 个主题包、80 张双语词卡，无需语言模型即可创建。离线词库只覆盖这些主题；未覆盖的主题会明确提示，不会自动替换成水果等无关词表。自定义词表中没有内置释义的词会保留为空白草稿，供手动补充或使用语言模型生成。IPA 查表与拼读自动拆分仍需结合实际发音检查。阅读备考词包不宣称对应任何特定考试大纲。

## 新安装

按项目 README 配置 `.env` 后运行：

```powershell
npm ci
npm run db:push
npm run db:seed
npm run build
```

`db:push` 会直接创建包含 `Project.learningProfile` 的完整结构。新安装不应执行下面的增量 SQL。

## 已有数据库

本项目此前使用 `prisma db push`，没有 Prisma migration 基线。本次提供独立、只增加字段的版本化 SQL：`prisma/manual-migrations/20261204_learning_profile.sql`。它为旧项目赋予 `preschool` 默认值，保留原来的启蒙用途，不删除或重写词卡。

升级前先在 SQLite 客户端运行 `PRAGMA table_info('Project');`。若已经有 `learningProfile`，说明数据库已升级，不要重复执行 SQL，也不要使用 `migrate reset`。新建字段时只选择增量 SQL 或 `db:push` 中的一种路径。

1. 停止应用和导出任务，确认 `.env` 的 `DATABASE_URL` 指向预期数据库。默认路径是 `data/acorncards.db`（相对于 `prisma/schema.prisma` 解析）。以下操作先在数据库副本上验证，再用于真实数据。
2. 使用 SQLite 备份功能制作一致性备份。不要在应用仍写入时只复制 `.db` 文件而遗漏 WAL。也可在应用停止后通过 Prisma 执行以下 SQLite 命令；先创建备份目录，并替换为自己的绝对路径，目标文件必须尚不存在：

```powershell
@'
VACUUM INTO 'C:/backups/acorncards-before-learning-profile.db';
'@ | npx prisma db execute --stdin --schema prisma/schema.prisma
```

3. 使用 SQLite 客户端打开备份，执行 `PRAGMA integrity_check;` 并确认结果为 `ok`；核对项目和词卡数量。另行保留 `data/projects` 中的图片、音频等资产及 `.env` 配置。数据库备份不包含外部文件。
4. 在完成备份检查后执行一次增量更新：

```powershell
npx prisma db execute --file prisma/manual-migrations/20261204_learning_profile.sql --schema prisma/schema.prisma
npm run db:generate
npm run build
```

5. 启动应用，打开旧项目并核对词卡数量、图像和导出；创建一个职场或自在乐学项目，检查场景、默认卡面、离线生成、复制和打印预览。通过这些检查后再恢复正常写入。

自动测试与本次开发使用隔离工作区的数据库；合并代码不代表已经升级用户正在使用的数据库或部署环境。

## 恢复

新增字段可以被旧版本代码忽略，应用回滚通常无需删列。若必须恢复数据，先停止应用，把已验证的备份复制到一个新的数据库文件名，并将 `DATABASE_URL` 指向该文件，再运行对应版本的应用。保留原数据库及其 WAL/SHM 文件以供排查，避免把旧备份与原数据库的 WAL 混用。确认项目、词卡和外部资产可读取后再恢复写入；备份后的新增数据不会自动出现在恢复库中。
