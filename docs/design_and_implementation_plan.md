# AcornCards（橡果词卡）完整设计与实现方案

> **项目定位**：面向 3–6 岁学龄前与幼小衔接英语启蒙的 **Local-First AI 内容生产工作台**。  
> **品牌寓意**：*Acorn*（小橡果）寓意「每一颗小小的启蒙种子，终将长成参天大树」，高度契合欧美经典温暖绘本水彩美学。  
> **核心理念**：输入一个启蒙主题，一次审核与生图，通过「一套 React 模板、四端统一渲染」，一键产出 **小红书 3:4 高清词卡 PNG + A4 可打印高清 PDF + 9:16 配音动效短视频 MP4**，实现自媒体引流与打印资料变现的「一鱼三吃」。

---

## 1. 产品定位与核心护城河

### 1.1 目标用户与商业闭环

| 维度 | 决策内容 | 商业与运营价值 |
| :--- | :--- | :--- |
| **品牌/仓库名** | **AcornCards / 橡果词卡**（仓库建议 `acorn-cards`） | 温暖欧美绘本童书调性，兼顾 GitHub 工具名、小红书/抖音账号名与资料水印，且天然适合延展小橡果/小松鼠品牌徽标 |
| **目标受众** | 3–6 岁学龄前与幼小衔接儿童及其家长 | 家长付费意愿强、对颜值与专业度双敏感，小红书收藏/转化率最高 |
| **视觉主打** | **温暖绘本水彩 / 彩铅风**（奶油底色 `#FDF8F0` + 橡果暖棕/森林绿点缀） | 告别廉价 AI 塑料感，形成强辨识度账号视觉，且打印成实体卡质感极佳 |
| **三大产出** | 1) 小红书 3:4 图文词卡<br>2) A4 可打印闪卡 PDF<br>3) 9:16 配音动效短视频 MP4 | 同一词库素材跨平台分发：小红书图文获客 → 抖音/视频号扩量 → 私域/店铺卖高清 PDF 资料包 |

### 1.2 第一优先级护城河：权威音标双校验 + 自然拼读彩色拆解

市面绝大多数 AI 生成的英语词卡存在两大硬伤：**音标符号乱码/画错**、**自然拼读缺少视觉规律**。AcornCards 通过**分层混合架构**彻底解决：

1. **插画与文字彻底解耦**：生图模型只负责绘制「纯插画（无任何文字、无边框、奶油柔和底色）」，彻底杜绝 AI 错字、错音标与版式参差不齐。
2. **权威 IPA 音标双校验**：LLM 生成词条后，后端强制查表比对本地开源权威音标词典（`open-dict-data/ipa-dict` 的 `en_US` 与 `en_UK` 词库 + CMU Pronouncing Dictionary）。若 LLM 音标与词典不一致，系统自动标黄警示并一键采用权威音标，确保 0 错率。
3. **自然拼读（Phonics）教学级彩色拆解**：将单词结构化拆分为「音节 + 音素片段（Phonics Chunks）」，按国际启蒙教学惯例自动着色：
   - **短元音 / 长元音 / 元音组合**（如 `a`, `ee`, `oa`）：暖珊瑚红 `#D95D4B`
   - **辅音 / 辅音组合**（如 `b`, `sh`, `ch`, `tr`）：深暖棕灰 `#3E352F`
   - **神奇静音 e（Magic E）或不发音字母**（如 `cak-e` 中的 `e`、`kn-ee` 中的 `k`）：浅雾灰 `#9E948B`
   - **音节分隔点**：居中柔和圆点 `·`（如 `ap · ple`）

---

## 2. 系统总体架构（分层混合 + 四端复用）

```mermaid
flowchart TD
    U["创作者（本地浏览器 Web Studio）"] --> W["Next.js App Router 本地工作台"]

    subgraph AI["插件化 AI 与词典引擎层"]
        LLM["文本 LLM Adapter（OpenAI 兼容 / Gemini）"]
        DICT["本地权威 IPA 词典库（en_US & en_UK）"]
        IMG["生图 Adapter（Gemini 2.5 Flash Image / GPT Image / 中转）"]
        TTS["配音 Adapter（默认 Edge-TTS / 可扩展 OpenAI TTS / ElevenLabs）"]
    end

    subgraph DATA["本地持久化存储"]
        DB["SQLite（Prisma ORM）"]
        FS["本地素材目录 data/projects/{slug}/"]
    end

    subgraph RENDER["统一 React 渲染层（一套组件，四端复用）"]
        COMP["共享 React + Tailwind 词卡组件库"]
        PREV["1. Web 实时可视化预览"]
        PW["2. Playwright 无头浏览器导出"]
        REM["3. Remotion 帧级视频渲染引擎"]
    end

    W --> LLM
    LLM --> DICT
    W --> IMG
    W --> TTS
    W <--> DB
    IMG --> FS
    TTS --> FS
    DB --> COMP
    FS --> COMP

    COMP --> PREV
    COMP --> PW
    COMP --> REM

    PW --> OUT1["小红书 3:4 高清 PNG 组图"]
    PW --> OUT2["A4 四宫格/双面打印 PDF"]
    REM --> OUT3["9:16 音节高亮配音短视频 MP4"]
```

### 为什么这套架构最适合你？

- **零云端服务器成本**：所有数据存放在本地 SQLite 和本地文件夹，Playwright 与 Remotion 直接调用本机 CPU/GPU 渲染，无高昂的云端视频渲染计费。
- **所见即所得，单张可控**：任意一张插画不满意，直接点该卡片的「单张重绘」或微调 Prompt；任意音标/例句修改后，三端导出结果秒级同步更新。
- **代码复用率最大化**：小红书图卡、打印 PDF 卡片、短视频画面共享同一套 React 组件与 Design Tokens，改一次配色/字体/水印，三端全部生效。

---

## 3. 核心业务工作流设计

```mermaid
sequenceDiagram
    participant C as 创作者
    participant UI as Web 工作台
    participant LLM as LLM + IPA 词典
    participant IMG as 生图引擎
    participant TTS as Edge-TTS 引擎
    participant EXP as Playwright / Remotion

    C->>UI: 1. 输入主题（如 "Fruits 水果 12词"）或粘贴自定义词表
    UI->>LLM: 2. 生成结构化词条（单词/自然拼读拆分/中文/亲子例句/英文画图Prompt）
    LLM-->>UI: 3. 本地 IPA 词典双校验（自动补全美音+英音并标记差异）
    C->>UI: 4. 审核并微调词表（支持一键切换美音/英音、手动改拆词）
    C->>UI: 5. 点击「批量生成插画」与「批量生成配音」
    UI->>IMG: 并发队列生成水彩纯插画（自动注入画风固定词）
    UI->>TTS: 并发生成单词慢读/常速/例句 MP3 及词级时间戳
    IMG-->>UI: 返回本地图片路径（保留历史版本，支持单张重绘对比）
    TTS-->>UI: 返回音频文件与对齐时间轴
    C->>UI: 6. 在可视化画布中预览词卡、试听语音、选择水印与版式
    C->>UI: 7. 一键导出三端物料（PNG 组图 + A4 PDF + 9:16 MP4）
    UI->>EXP: 后台任务渲染并输出到 exports/ 目录
    EXP-->>C: 导出完成，一键打开本地输出文件夹
```

---

## 4. 技术栈选型与关键工程细节

| 层级 | 推荐选型 | 选型理由 |
| :--- | :--- | :--- |
| **应用框架** | **Next.js 15 (App Router) + TypeScript** | 前后端一体化，API Routes 直接承接本地文件系统、SQLite、Playwright 与 Remotion 调用 |
| **样式与组件** | **Tailwind CSS v4 + shadcn/ui** | 工作台后台开发极快，且 Tailwind 工具类在 Playwright 导出和 Remotion 视频中原生通用 |
| **数据库** | **SQLite + Prisma ORM** | 零配置单文件数据库，天然契合 Local-First 工作台，类型安全 |
| **音标词典** | **本地 JSON 索引（`ipa-dict` en_US / en_UK）** | 离线毫秒级查询，约 12 万词条（体积仅 ~8MB），彻底消灭 AI 编造错误音标的问题 |
| **图片/PDF 导出** | **Playwright (Chromium)** | 完美支持 CSS Grid、自定义 IPA 字体、`@page` A4 尺寸与 `deviceScaleFactor: 2~3` 高清截图 |
| **短视频渲染** | **Remotion 4.x** | 用 React 编写动画，精准控制 30fps 帧级时间轴、音节弹跳高亮与音频轨道混音，输出标准 H.264 MP4 |
| **默认配音** | **`edge-tts`（Node 封装或本地轻量调用）** | 免费、发音媲美商业微软神经语音（如 `en-US-AnaNeural` 童声 / `en-US-AriaNeural` 温柔女声），且自带词级时间戳 |
| **任务队列** | **轻量本地内存队列 + SQLite 状态持久化（`p-queue`）** | 控制生图 API 并发度（防限流 429），支持断点续跑与单卡重试 |

---

## 5. 插件化 AI 模型适配层设计

> [!NOTE]
> **关于你最初提到的 `gpt image 2.5 flare`**：  
> 该名称大概率对应 **Gemini 2.5 Flash Image**（Google 高性价比生图模型，也常被称为 Nano Banana）或 **OpenAI GPT Image**（如 `gpt-image-1`）或某第三方中转站中的自定义模型别名。  
> 通过下面的**插件化 Provider 抽象层**，你在工作台「设置页」只需填入 `BaseURL`、`API Key` 和任意 `Model Name` 即可无缝对接，无需改动一行业务代码。

### 5.1 统一 Provider 接口设计

```ts
// src/lib/ai/types.ts

export interface ImageGenRequest {
  prompt: string;
  aspectRatio: "1:1" | "3:4" | "4:3";
  stylePresetId: string;
  seed?: number;
}

export interface ImageGenResult {
  buffer: Buffer;
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  revisedPrompt?: string;
  modelUsed: string;
}

export interface ImageProvider {
  id: string;
  name: string;
  generate(req: ImageGenRequest): Promise<ImageGenResult>;
}

export interface TTSRequest {
  text: string;
  accent: "US" | "UK";
  voiceId: string;
  rate?: string; // 例如 "-20%" 用于慢速拼读，"+0%" 用于正常语速
}

export interface TTSResult {
  audioBuffer: Buffer;
  durationMs: number;
  wordTimings?: Array<{ word: string; startMs: number; endMs: number }>;
}

export interface TTSProvider {
  id: string;
  synthesize(req: TTSRequest): Promise<TTSResult>;
}
```

### 5.2 内置支持的驱动列表

1. **生图驱动 (`ImageProvider`)**：
   - `openai-compatible`：兼容 OpenAI `/v1/images/generations`（`gpt-image-1` / `dall-e-3`）以及绝大多数国内中转站接口。
   - `gemini-native`：原生支持 Google `@google/genai` SDK（`gemini-2.5-flash-image` / `imagen-3`），出图极快、绘本水彩风格表现极佳。
   - `openai-chat-image`：兼容部分通过 `/v1/chat/completions` 返回图片的中转模型格式。
2. **文本驱动 (`LLMProvider`)**：
   - 支持任意 OpenAI-compatible 与 Gemini 模型，通过 **Zod + Structured Outputs** 强制返回严格 JSON 格式的词条数据。
3. **配音驱动 (`TTSProvider`)**：
   - **默认免费**：`edge-tts`（推荐美音：`en-US-AriaNeural` 温柔启蒙女声 / `en-US-AnaNeural` 软萌童声；英音：`en-GB-MaisieNeural` / `en-GB-SoniaNeural`）。
   - **预留付费升级**：`openai-tts`（`gpt-4o-mini-tts` / `tts-1-hd`）、`elevenlabs`。

---

## 6. 内容数据结构与权威校验规范

### 6.1 词条核心 JSON Schema（Phonics + IPA）

```json
{
  "word": "apple",
  "phoneticUS": "/ˈæp.əl/",
  "phoneticUK": "/ˈæp.əl/",
  "ipaVerified": true,
  "ipaSource": "ipa-dict",
  "syllables": [
    {
      "text": "ap",
      "chunks": [
        { "letters": "a", "type": "vowel" },
        { "letters": "p", "type": "consonant" }
      ]
    },
    {
      "text": "ple",
      "chunks": [
        { "letters": "pl", "type": "consonant" },
        { "letters": "e", "type": "silent" }
      ]
    }
  ],
  "meaningZh": "苹果",
  "partOfSpeech": "n.",
  "exampleEn": "This red apple is sweet!",
  "exampleZh": "这个红苹果好甜呀！",
  "imagePromptSubject": "a single plump shiny red apple with a tiny fresh green leaf and a cute subtle smile, centered composition"
}
```

### 6.2 权威 IPA 双校验规则

1. **生成阶段**：LLM 按上述 JSON Schema 输出单词、自然拼读拆分与参考音标。
2. **校验阶段**：后端将 `word.toLowerCase()` 查表匹配本地 `en_US.json` 与 `en_UK.json`：
   - **完全命中**：直接以本地词典音标覆写 `phoneticUS` / `phoneticUK`，标记 `ipaVerified = true`。
   - **词组/未收录词**（如 `ice cream`）：按空格逐词查表拼接，并标为 `ipaSource = "composed"` 提醒创作者人工确认。
   - **拼读校验**：校验所有 `syllables[].chunks[].letters` 拼接后是否 100% 等于原词 `word`（忽略大小写），防止 LLM 漏字母或拼写错位。

### 6.3 温暖绘本水彩画风一致性 Prompt 规范

为保证同一套 12–20 张词卡看起来像同一位绘本画师绘制，系统采用 **「固定画风前缀 + 单词主体描述 + 严格负向约束」** 拼接模板：

```text
[Style Prefix - Warm Watercolor Preset]
Children's picture book illustration in warm hand-painted watercolor and soft colored pencil texture, gentle gouache details, cozy storybook aesthetic, centered single subject with generous clean breathing room around the edges, soft warm cream paper background (#FDF8F0), soft diffused daylight, charming and friendly for 3-6 year old kids.

[Subject]
{imagePromptSubject}

[Strict Constraints]
NO text, NO letters, NO words, NO numbers, NO phonetic symbols, NO watermark, NO frame or border, clean uniform cream background seamlessly fading at edges.
```

> [!TIP]
> **背景无缝融合技巧**：即使模型生成的底色略有色差（如 `#FCF6EC` 与卡片底色 `#FDF8F0` 有细微边界），前端组件可对插画容器应用柔和的 **径向边缘羽化遮罩（`mask-image: radial-gradient(...)`）** 或 `mix-blend-mode: multiply`，让水彩插画自然融进奶油纸面中，视觉质感瞬间达到出版级！

---

## 7. 数据库表结构设计（SQLite / Prisma）

```mermaid
erDiagram
    Project ||--o{ CardItem : contains
    CardItem ||--o{ ImageAsset : has_versions
    CardItem ||--o{ AudioAsset : has_audios
    Project ||--o{ ExportJob : produces
    StylePreset ||--o{ Project : styles

    Project {
        string id PK
        string title
        string slug UK
        string topic
        string accent "US or UK"
        string stylePresetId FK
        string watermarkText
        datetime createdAt
        datetime updatedAt
    }

    CardItem {
        string id PK
        string projectId FK
        int orderIndex
        string word
        string phoneticUS
        string phoneticUK
        boolean ipaVerified
        string phonicsJson
        string meaningZh
        string exampleEn
        string exampleZh
        string imagePrompt
        string activeImageId
        string status "draft|ready|error"
    }

    ImageAsset {
        string id PK
        string cardItemId FK
        string filePath
        string provider
        string model
        string promptUsed
        datetime createdAt
    }

    AudioAsset {
        string id PK
        string cardItemId FK
        string kind "word_slow|word_normal|example"
        string accent "US or UK"
        string voiceId
        string filePath
        int durationMs
        string timingsJson
    }

    StylePreset {
        string id PK
        string name
        string promptPrefix
        string promptNegative
        string themeJson
        boolean isDefault
    }

    ExportJob {
        string id PK
        string projectId FK
        string format "xhs_png|a4_pdf|video_mp4"
        string status "queued|running|done|failed"
        string outputPath
        string errorMessage
        datetime createdAt
    }
```

---

## 8. 视觉与排版规范（四端统一 Design Tokens）

### 8.1 橡果词卡（AcornCards）品牌配色与视觉符号

| Token 角色 | 色值 | 应用场景 |
| :--- | :--- | :--- |
| **奶油纸面底色** | `#FDF8F0` | 词卡、打印底版与视频主背景，柔和护眼、与水彩插画无缝融合 |
| **橡果暖棕（主品牌色）** | `#6B4E3D` | 卡片边框装饰、顶部主题徽标、小橡果手绘 SVG 徽章与品牌水印 |
| **森林嫩绿（辅助点缀）** | `#6A8E62` | 音标校验通过标签、主题分类胶囊、A4 打印页眉装饰 |
| **暖珊瑚红（元音高亮）** | `#D95D4B` | 自然拼读中的元音 / 元音字母组合，与短视频逐音节弹跳高亮 |
| **深暖棕灰（正文与辅音）** | `#3E352F` | 辅音字母、中文释义与亲子例句正文，比纯黑更柔和有绘本感 |
| **柔雾灰（不发音字母）** | `#9E948B` | Magic E / 不发音辅音字母、裁切虚线与次级标注 |

### 8.2 字体选型（彻底杜绝音标乱码与缺字）

为保证国际音标中的特殊字符（`æ`, `θ`, `ð`, `ʃ`, `ʒ`, `ŋ`, `ˈ`, `ˌ`, `ː`）在 Windows / macOS / Playwright / Remotion 下 100% 精准显示，项目在 `public/fonts/` 内置本地免费商用字体文件：

| 用途 | 推荐免费商用字体 | 说明 |
| :--- | :--- | :--- |
| **英文单词 / 自然拼读** | **Quicksand** 或 **Fredoka**（SemiBold / Bold） | 圆润亲和、字母 `a` 与 `g` 采用儿童启蒙标准的**单层手写体**（非印刷双层 `a`），极适合 3–6 岁认读！ |
| **国际音标（IPA）** | **Charis SIL** 或 **Noto Sans** | 完整覆盖所有国际音标字符，重音符 `ˈ` 与长音符 `ː` 间距精准不粘连 |
| **中文释义 / 例句** | **霞鹜文楷（LXGW WenKai）** 或 **思源柔黑 / 得意黑** | 温暖绘本手感，免费可商用 |

### 8.3 三端输出版式规格

| 输出格式 | 画布规格 | 版式结构 | 渲染方式 |
| :--- | :--- | :--- | :--- |
| **小红书 3:4 词卡 PNG** | `1242 × 1656 px`（3:4，2x 高清） | 顶部橡果主题徽标 → 中央超大水彩插画（占 52%）→ 彩色自然拼读大字 → 精准 IPA 音标胶囊 → 中文释义 + 亲子例句卡 → 底部 `@橡果词卡 · AcornCards` 水印 | Playwright 访问 `/render/xhs/[cardId]` 截图导出 |
| **A4 可打印 PDF** | `210 × 297 mm`（300 DPI） | **四宫格单面版**（每页 4 张 A6 闪卡，带浅灰虚线裁切角标） + **可选双面版**（正面纯图猜词、背面单词/拼读/音标/例句，自动镜像对齐背面排版） | Playwright 访问 `/render/pdf/[projectId]` 调用 `page.pdf({ format: 'A4', printBackground: true })` |
| **9:16 动效短视频 MP4** | `1080 × 1920 px`，30fps，H.264 + AAC | 单张词卡约 7–9 秒节奏：<br>1. **0–1.5s**：插画弹簧入场 + 气泡音效<br>2. **1.5–3.5s**：彩色音节按次序弹跳高亮 + **慢速拼读音频**<br>3. **3.5–5.5s**：完整单词 + 音标弹出 + **常速朗读两遍**<br>4. **5.5–8.5s**：底部中文释义与亲子例句卡片滑入 + **例句朗读**<br>支持多词串联成 30–60 秒主题合集视频 + 柔和背景轻音乐 | Remotion 复用 `<WordCardCanvas />` 组件，按音频实际 `durationMs` 动态计算每帧起止位置 |

---

## 9. 项目目录结构规划

建议在 `C:\Users\jiaxie\.gemini\antigravity\scratch\acorn-cards` 下创建项目：

```text
acorn-cards/
├── prisma/
│   └── schema.prisma               # SQLite 数据模型定义
├── data/                           # 本地数据（.gitignore 忽略用户产出）
│   ├── dict/
│   │   ├── en_US.json              # 离线权威美式 IPA 词典
│   │   └── en_UK.json              # 离线权威英式 IPA 词典
│   ├── projects/                   # 各主题项目的插画/音频原文件
│   └── exports/                    # 导出的 PNG / PDF / MP4 成品包
├── public/
│   ├── fonts/                      # Quicksand / Charis SIL / LXGW WenKai
│   └── sfx/                        # 短视频轻量音效（翻页声/波普弹出声/BGM）
├── src/
│   ├── app/
│   │   ├── page.tsx                # 项目列表与仪表盘
│   │   ├── projects/[id]/page.tsx  # 核心工作台（词表审核 / 批量生图 / 单卡重绘 / 导出）
│   │   ├── settings/page.tsx       # AI Provider、API Key、画风预设与水印配置
│   │   ├── render/                 # 无头渲染专用路由（无导航栏，供 Playwright 截图/打 PDF）
│   │   │   ├── xhs/[cardId]/page.tsx
│   │   │   └── pdf/[projectId]/page.tsx
│   │   └── api/                    # 后端接口（词条生成/校验/生图/配音/导出任务）
│   ├── components/
│   │   ├── cards/                  # 【核心】四端复用的统一词卡组件
│   │   │   ├── AcornEmblem.tsx     # 橡果词卡专属手绘风 SVG 徽章与水印
│   │   │   ├── PhonicsWord.tsx     # 自然拼读彩色拆解渲染组件
│   │   │   ├── IpaBadge.tsx        # 美/英音标胶囊组件
│   │   │   └── WordCardCanvas.tsx  # 标准绘本水彩词卡主组件
│   │   └── studio/                 # 工作台交互组件（词表编辑器、图片版本对比弹窗等）
│   ├── remotion/                   # Remotion 视频合成工程（直接 import components/cards）
│   │   ├── Root.tsx
│   │   ├── WordCardVideo.tsx       # 单词/合集 9:16 动效视频编排
│   │   └── renderVideo.ts          # 服务端调用 @remotion/renderer 导出 MP4
│   └── lib/
│       ├── ai/                     # 插件化 LLM / Image / TTS Provider 适配层
│       ├── dict/ipaLookup.ts       # 权威音标查表与拼读一致性校验
│       └── export/                 # Playwright PNG/PDF 批量导出器
├── package.json
└── next.config.ts
```

---

## 10. 分阶段实施路线图（MVP → 变现增强）

### Phase 1：MVP 跑通核心闭环（第 1–2 周）
目标：**从输入主题到产出第一套可直接发布小红书与售卖打印的成品包**。
1. 初始化 Next.js + TypeScript + Tailwind + SQLite/Prisma 骨架与内置字体。
2. 集成离线 `en_US` / `en_UK` IPA 词典，实现「主题词条生成 + 权威音标双校验 + 彩色自然拼读拆分」接口与词表编辑页。
3. 实现插件化 `ImageProvider`（首批内置 `openai-compatible` + `gemini-native`），内置**温暖绘本水彩风**预设，支持批量生成、进度展示与**单张重绘**（保留历史图以便择优）。
4. 构建共享 `<WordCardCanvas />` 卡片组件，接入 Playwright 一键导出 **小红书 3:4 PNG 组图** 与 **A4 四宫格打印 PDF**。

### Phase 2：打通配音与动效短视频（第 3 周）
目标：**升级为完整的「一鱼三吃」多平台内容工厂**。
1. 接入 `Edge-TTS`（支持美音/英音与慢速拼读/常速/例句三轨音频生成）与工作台在线试听。
2. 搭建 Remotion 9:16 竖屏视频模板，直接复用 `<WordCardCanvas />`，实现「插画入场 → 音节高亮拼读 → 单词音标跟读 → 亲子例句」自动按音频时长对齐编排，一键渲染 MP4。
3. 导出目录自动按小红书/打印/视频分类整理，支持一键打包 ZIP。

### Phase 3：自媒体增长与高客单变现增强（第 4 周及以后）
1. **封面与尾页生成器**：自动生成高点击 3:4 主题合集封面（如「3-6岁水果启蒙 12 词｜附音标与打印版」）与私域引流尾页图。
2. **双面打印模式 + 配套音频包**：一键输出正反双面闪卡 PDF（正面纯图猜词、背面拼读音标例句）+ 打包主题 MP3 磨耳朵合集。
3. **多画风预设管理**：除默认水彩风外，在设置页自由新增 3D 黏土风、马卡龙扁平风或固定 IP 主角预设。

---

## 11. 风险与避坑清单

> [!WARNING]
> 1. **切勿直接相信 LLM 输出的音标**：即便是顶级大模型，在英美音混用、重音位置和弱读元音 `/ə/` 上仍有约 5–10% 的隐蔽错误。务必坚持「本地词典强校验 + UI 显眼标记未命中词」。
> 2. **生图并发与成本防失控**：批量生成 20 张图时，并发数建议限制在 `2–3`，失败自动指数退避重试，且每次重绘只针对单张卡片，避免误点全量重跑烧掉额度。
> 3. **儿童认读字形细节**：很多英文字体默认把小写 `a` 渲染成双层印刷体（`ɑ` 顶部带钩），对 3–6 岁刚学写字和自然拼读的孩子不友好；选用 **Quicksand / Fredoka** 能保证标准的单层圆体 `a` 与 `g`。
> 4. **Remotion 与 Playwright 环境依赖**：Windows 下首次运行需确保本地已安装 Chromium（Playwright 自动下载）与 FFmpeg（Remotion 自动内置或使用系统 FFmpeg），初始化脚本中应提供一键自检命令 `npm run doctor`。
