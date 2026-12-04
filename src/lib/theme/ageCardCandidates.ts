import type { WordCardData } from "@/components/cards/WordCardCanvas";
import { heuristicPhonicsSplit } from "@/lib/phonics/schema";
import {
  DEFAULT_CARD_DESIGN,
  type CardDesignConfig,
} from "@/lib/theme/cardTemplates";
import {
  getLearningProfile,
  type LearningProfileId,
} from "@/lib/vocab/learningProfiles";

export interface AgeCardCandidate {
  id: string;
  profileId: LearningProfileId;
  rank: number;
  name: string;
  badge: string;
  rationale: string;
  design: CardDesignConfig;
}

function makeDesign(partial: Partial<CardDesignConfig>): CardDesignConfig {
  return { ...DEFAULT_CARD_DESIGN, ...partial };
}

/**
 * Guaranteed >= 10 art-directed candidate card designs for every age group /
 * learning profile (6 profiles × 10 candidates = 60 distinct proposals).
 * Candidate #1 in each profile mirrors getProfileCardDesign(profileId).
 */
export const AGE_CARD_CANDIDATES: Record<
  LearningProfileId,
  readonly AgeCardCandidate[]
> = {
  preschool: [
    {
      id: "preschool-01-storybook-warm",
      profileId: "preschool",
      rank: 1,
      name: "暖阳绘本邮票",
      badge: "适龄首选",
      rationale: "拱形水彩画框配首字母印章与拼读点，像翻开一本睡前绘本。",
      design: makeDesign({
        template: "storybook",
        palette: "acorn-warm",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "preschool-02-kawaii-strawberry",
      profileId: "preschool",
      rank: 2,
      name: "草莓云朵糖果",
      badge: "3–5岁偏爱",
      rationale: "柔粉圆润气泡边与糖果字母徽章，降低陌生感、提升认读兴趣。",
      design: makeDesign({
        template: "kawaii-pastel",
        palette: "strawberry-milk",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "large",
      }),
    },
    {
      id: "preschool-03-montessori-pure",
      profileId: "preschool",
      rank: 3,
      name: "蒙氏纯白三段卡",
      badge: "早教经典",
      rationale: "极简留白去除视觉干扰，帮助幼儿把注意力集中在图像与拼读上。",
      design: makeDesign({
        template: "montessori",
        palette: "acorn-warm",
        showSoundCues: true,
        showLetterStamp: true,
        showIpa: false,
        fontScale: "large",
      }),
    },
    {
      id: "preschool-04-picture-stamp-terracotta",
      profileId: "preschool",
      rank: 4,
      name: "赤陶邮票画廊",
      badge: "视觉收藏",
      rationale: "邮票锯齿边框配暖赤陶色，适合贴在绘本墙与成长手账中。",
      design: makeDesign({
        template: "picture-stamp",
        palette: "terracotta-clay",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "preschool-05-rainbow-honey",
      profileId: "preschool",
      rank: 5,
      name: "蜂蜜彩虹积木",
      badge: "自然拼读",
      rationale: "彩带页眉与拍手音节计数，元音高亮如积木块，边拍手边拼读。",
      design: makeDesign({
        template: "rainbow-phonics",
        palette: "honey-butter",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "preschool-06-meadow-polaroid",
      profileId: "preschool",
      rank: 6,
      name: "蜂蜜手账拍立得",
      badge: "小红书爆款",
      rationale: "双纸胶带拍立得画幅配撞色字母贴纸，亲子打卡出片率极高。",
      design: makeDesign({
        template: "meadow",
        palette: "honey-butter",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "preschool-07-botanical-matcha",
      profileId: "preschool",
      rank: 7,
      name: "抹茶森林绘本",
      badge: "自然主题",
      rationale: "抹茶护眼底色与植物角花，特别契合动物、水果与户外主题。",
      design: makeDesign({
        template: "botanical",
        palette: "matcha-forest",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "preschool-08-ocean-explorer-sky",
      profileId: "preschool",
      rank: 8,
      name: "晴空探险徽章",
      badge: "小小探险家",
      rationale: "星辰盾牌画框与晴空渐变，激发好奇心与主题探索成就感。",
      design: makeDesign({
        template: "ocean-explorer",
        palette: "sky-cloud",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "preschool-09-kawaii-lavender",
      profileId: "preschool",
      rank: 9,
      name: "薰衣草晚安故事",
      badge: "睡前共读",
      rationale: "柔和薰衣草配色搭配精简例句，适合睡前 5 分钟轻声共读。",
      design: makeDesign({
        template: "kawaii-pastel",
        palette: "lavender-dream",
        showSoundCues: true,
        showLetterStamp: true,
        showIpa: false,
        fontScale: "standard",
      }),
    },
    {
      id: "preschool-10-chalkboard-sage",
      profileId: "preschool",
      rank: 10,
      name: "森绿小小黑板",
      badge: "亲子互动",
      rationale: "黑板课堂小剧场风格，家长当小老师指读音节，互动感十足。",
      design: makeDesign({
        template: "chalkboard-class",
        palette: "botanical-sage",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "large",
      }),
    },
  ],

  school: [
    {
      id: "school-01-rainbow-sky",
      profileId: "school",
      rank: 1,
      name: "晴空彩虹拼读",
      badge: "适龄首选",
      rationale: "清晰音节积木块与元/辅音图例条，助力小学自然拼读与听写。",
      design: makeDesign({
        template: "rainbow-phonics",
        palette: "sky-cloud",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "school-02-chalkboard-matcha",
      profileId: "school",
      rank: 2,
      name: "抹茶黑板课堂",
      badge: "课堂板书",
      rationale: "还原教室绿板板书节奏，带音节拍点与完整例句，课后复习高效。",
      design: makeDesign({
        template: "chalkboard-class",
        palette: "matcha-forest",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "school-03-ocean-explorer-nordic",
      profileId: "school",
      rank: 3,
      name: "北欧探索者徽章",
      badge: "科普阅读",
      rationale: "青灰探险徽章版式，适合科学、地理与校园故事主题拓展。",
      design: makeDesign({
        template: "ocean-explorer",
        palette: "nordic-slate",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "school-04-meadow-journal",
      profileId: "school",
      rank: 4,
      name: "晴空方格手账",
      badge: "笔记打卡",
      rationale: "方格纸纹加拍立得相框，孩子像集邮一样整理自己的英语词库。",
      design: makeDesign({
        template: "meadow",
        palette: "sky-cloud",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "school-05-picture-stamp-acorn",
      profileId: "school",
      rank: 5,
      name: "博物邮票词卡",
      badge: "收藏图鉴",
      rationale: "经典图鉴邮票比例，兼顾大插画、权威音标与双语例句。",
      design: makeDesign({
        template: "picture-stamp",
        palette: "acorn-warm",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "school-06-vintage-ticket-honey",
      profileId: "school",
      rank: 6,
      name: "博物馆探索票根",
      badge: "文艺进阶",
      rationale: "复古编目与锯齿撕票线，把每单元核心词汇变成主题入场券。",
      design: makeDesign({
        template: "vintage-ticket",
        palette: "honey-butter",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "school-07-botanical-sage",
      profileId: "school",
      rank: 7,
      name: "青苔标本图册",
      badge: "学科词典",
      rationale: "出版物级别的上下分栏结构，适合打印装订成册。",
      design: makeDesign({
        template: "botanical",
        palette: "botanical-sage",
        showSoundCues: true,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "school-08-study-notes-sky",
      profileId: "school",
      rank: 8,
      name: "学霸横线练习本",
      badge: "默写自测",
      rationale: "过渡到文字主导的笔记卡面，底部预留记忆线索横线区。",
      design: makeDesign({
        template: "study-notes",
        palette: "sky-cloud",
        showSoundCues: true,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "school-09-montessori-matcha",
      profileId: "school",
      rank: 9,
      name: "护眼蒙氏极简卡",
      badge: "打印省墨",
      rationale: "干净清爽的无噪点布局，A4 四宫格黑白或彩色打印都锐利。",
      design: makeDesign({
        template: "montessori",
        palette: "matcha-forest",
        showSoundCues: true,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "school-10-storybook-terracotta",
      profileId: "school",
      rank: 10,
      name: "暖陶故事书签",
      badge: "课外精读",
      rationale: "绘本拱框配赤陶暖色，适合分级读物与章节书生词积累。",
      design: makeDesign({
        template: "storybook",
        palette: "terracotta-clay",
        showSoundCues: true,
        showLetterStamp: true,
        fontScale: "compact",
      }),
    },
  ],

  exam: [
    {
      id: "exam-01-study-notes-graphite",
      profileId: "exam",
      rank: 1,
      name: "经典黑白学霸笔记",
      badge: "适龄首选",
      rationale: "纯黑白横线笔记纸配记忆线索栏，激光打印零耗彩且焦点纯粹。",
      design: makeDesign({
        template: "study-notes",
        palette: "graphite",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "exam-02-cornell-midnight",
      profileId: "exam",
      rank: 2,
      name: "午夜墨蓝康奈尔卡",
      badge: "精读神器",
      rationale: "左栏词条音标、右栏释义语境，符合康奈尔主动回忆复习法。",
      design: makeDesign({
        template: "cornell-memo",
        palette: "midnight-ink",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "exam-03-cornell-sage",
      profileId: "exam",
      rank: 3,
      name: "青苔护眼康奈尔",
      badge: "长时间刷词",
      rationale: "低饱和青苔底色缓解夜间刷词视疲劳，清晰划分核心义项。",
      design: makeDesign({
        template: "cornell-memo",
        palette: "botanical-sage",
        showSoundCues: true,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "exam-04-editorial-noir",
      profileId: "exam",
      rank: 4,
      name: "画廊曜石精排版",
      badge: "高频核心",
      rationale: "大号衬线字头配细腻分界线，像精装英文原版词典摘录。",
      design: makeDesign({
        template: "editorial",
        palette: "atelier-noir",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "exam-05-study-notes-nordic",
      profileId: "exam",
      rank: 5,
      name: "北欧青灰复习卡",
      badge: "冷静专注",
      rationale: "冷调青灰网格强化逻辑秩序感，长例句与多义项同样从容。",
      design: makeDesign({
        template: "study-notes",
        palette: "nordic-slate",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "compact",
      }),
    },
    {
      id: "exam-06-executive-midnight",
      profileId: "exam",
      rank: 6,
      name: "瑞士网格学术简报",
      badge: "写作积累",
      rationale: "模块化凸显地道搭配与书面语境，方便议论文写作迁移。",
      design: makeDesign({
        template: "executive-brief",
        palette: "midnight-ink",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "exam-07-high-contrast-print",
      profileId: "exam",
      rank: 7,
      name: "极致清晰冲刺卡",
      badge: "考前速览",
      rationale: "超高对比度大字排版，适合考前快速过词与便携双面抽背。",
      design: makeDesign({
        template: "high-contrast",
        palette: "graphite",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "exam-08-cornell-terracotta",
      profileId: "exam",
      rank: 8,
      name: "赤陶错词攻坚卡",
      badge: "错题强化",
      rationale: "赤陶重点色标记顽固高频词，配合音节拆分攻克拼写难关。",
      design: makeDesign({
        template: "cornell-memo",
        palette: "terracotta-clay",
        showSoundCues: true,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "exam-09-zen-serif-reading",
      profileId: "exam",
      rank: 9,
      name: "书页精读慢背卡",
      badge: "阅读理解",
      rationale: "仿纸质书页的舒展排版，将长难词置于自然上下文中内化。",
      design: makeDesign({
        template: "zen-serif",
        palette: "acorn-warm",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "exam-10-vintage-ticket-slate",
      profileId: "exam",
      rank: 10,
      name: "复古编目记忆卡",
      badge: "图文联想",
      rationale: "结合视觉联想插画与博物馆索引编号，打破枯燥背词倦怠。",
      design: makeDesign({
        template: "vintage-ticket",
        palette: "nordic-slate",
        showSoundCues: true,
        showLetterStamp: false,
        fontScale: "compact",
      }),
    },
  ],

  work: [
    {
      id: "work-01-editorial-midnight",
      profileId: "work",
      rank: 1,
      name: "午夜墨蓝极简杂志",
      badge: "适龄首选",
      rationale: "克制利落的杂志级排印，直奔词义与职场例句，毫无幼稚感。",
      design: makeDesign({
        template: "editorial",
        palette: "midnight-ink",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "work-02-executive-noir",
      profileId: "work",
      rank: 2,
      name: "画廊曜石商务简报",
      badge: "高管审美",
      rationale: "瑞士现代主义细线网格，呈现专业汇报、邮件与谈判级质感。",
      design: makeDesign({
        template: "executive-brief",
        palette: "atelier-noir",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "work-03-executive-nordic",
      profileId: "work",
      rank: 3,
      name: "北欧青灰战略简报",
      badge: "跨国协作",
      rationale: "冷静通透的北欧色调，清晰分隔关键词、音标与会议实用表达。",
      design: makeDesign({
        template: "executive-brief",
        palette: "nordic-slate",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "work-04-cornell-noir",
      profileId: "work",
      rank: 4,
      name: "曜石康奈尔行业卡",
      badge: "领域术语",
      rationale: "左词右注双栏结构，快速沉淀产品、技术或金融行业高频词。",
      design: makeDesign({
        template: "cornell-memo",
        palette: "atelier-noir",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "work-05-editorial-sage",
      profileId: "work",
      rank: 5,
      name: "青苔质感通勤卡",
      badge: "通勤微学",
      rationale: "自然克制的松苔色调，在手机端浏览清爽舒适，碎片时间即看即用。",
      design: makeDesign({
        template: "editorial",
        palette: "botanical-sage",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "work-06-study-notes-midnight",
      profileId: "work",
      rank: 6,
      name: "墨蓝会议笔记卡",
      badge: "输出沉淀",
      rationale: "横线笔记区辅助记录个人例句与客户沟通场景，强化主动输出。",
      design: makeDesign({
        template: "study-notes",
        palette: "midnight-ink",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "work-07-boarding-pass-biz",
      profileId: "work",
      rank: 7,
      name: "商旅出差登机牌",
      badge: "海外差旅",
      rationale: "专为海外出差、展会寒暄与英文简报设计的口语提示卡。",
      design: makeDesign({
        template: "boarding-pass",
        palette: "midnight-ink",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "work-08-executive-terracotta",
      profileId: "work",
      rank: 8,
      name: "赤陶创意简报卡",
      badge: "设计/市场",
      rationale: "暖赤陶视觉锚点兼具专业度与温度，适合创意与品牌团队。",
      design: makeDesign({
        template: "executive-brief",
        palette: "terracotta-clay",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "work-09-zen-serif-focus",
      profileId: "work",
      rank: 9,
      name: "午后书房静读卡",
      badge: "深度阅读",
      rationale: "优雅衬线与留白呼吸感，配合商业书籍与行业长文精读。",
      design: makeDesign({
        template: "zen-serif",
        palette: "atelier-noir",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "work-10-high-contrast-desk",
      profileId: "work",
      rank: 10,
      name: "黑白极简工位卡",
      badge: "桌面立牌",
      rationale: "高对比纯黑白极速印刷版，放一张在显示器旁，每天内化一词。",
      design: makeDesign({
        template: "high-contrast",
        palette: "graphite",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
  ],

  travel: [
    {
      id: "travel-01-pocket-sky",
      profileId: "travel",
      rank: 1,
      name: "晴空旅行口袋护照",
      badge: "适龄首选",
      rationale: "护照式主题顶栏配情境对话模块，点餐、问路与入住开口即用。",
      design: makeDesign({
        template: "travel-notes",
        palette: "sky-cloud",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "travel-02-boarding-nordic",
      profileId: "travel",
      rank: 2,
      name: "北欧头等舱登机牌",
      badge: "出行仪式感",
      rationale: "航空登机牌撕线与双语航段短句，装满出发前的期待感。",
      design: makeDesign({
        template: "boarding-pass",
        palette: "nordic-slate",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "travel-03-boarding-terracotta",
      profileId: "travel",
      rank: 3,
      name: "地中海落日登机牌",
      badge: "度假风情",
      rationale: "赤陶暖阳色调呼应欧洲小镇与海岛假期，视觉明快温暖。",
      design: makeDesign({
        template: "boarding-pass",
        palette: "terracotta-clay",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "travel-04-travel-botanical",
      profileId: "travel",
      rank: 4,
      name: "森系露营护照卡",
      badge: "自然徒步",
      rationale: "青苔森林色系搭配清晰双语短句，适合国家公园与自由行。",
      design: makeDesign({
        template: "travel-notes",
        palette: "botanical-sage",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "travel-05-vintage-ticket-warm",
      profileId: "travel",
      rank: 5,
      name: "复古欧铁车票卡",
      badge: "图文纪念",
      rationale: "锯齿车票边框加插画舞台，既能练口语又能当旅途手账藏品。",
      design: makeDesign({
        template: "vintage-ticket",
        palette: "acorn-warm",
        showSoundCues: false,
        showLetterStamp: true,
        fontScale: "standard",
      }),
    },
    {
      id: "travel-06-picture-stamp-sky",
      profileId: "travel",
      rank: 6,
      name: "明信片邮票风",
      badge: "城市漫游",
      rationale: "如同一张寄自异国的明信片，图像、音标与日常短句相得益彰。",
      design: makeDesign({
        template: "picture-stamp",
        palette: "sky-cloud",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "travel-07-editorial-honey",
      profileId: "travel",
      rank: 7,
      name: "暖金城市指南卡",
      badge: "咖啡馆点单",
      rationale: "蜂蜜暖色极简指南风，放大实用句型，排队点餐低头一秒找到。",
      design: makeDesign({
        template: "editorial",
        palette: "honey-butter",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "travel-08-cornell-sky",
      profileId: "travel",
      rank: 8,
      name: "双栏行前速记卡",
      badge: "行前备忘",
      rationale: "左栏高频关键词、右栏完整礼貌句式，起飞前 10 分钟速刷。",
      design: makeDesign({
        template: "cornell-memo",
        palette: "sky-cloud",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "standard",
      }),
    },
    {
      id: "travel-09-zen-serif-warm",
      profileId: "travel",
      rank: 9,
      name: "大字随身口语卡",
      badge: "长辈出行",
      rationale: "加大字号配高对比音标与暖纸底，带父母出国旅行同样好用。",
      design: makeDesign({
        template: "zen-serif",
        palette: "botanical-sage",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "travel-10-high-contrast-pocket",
      profileId: "travel",
      rank: 10,
      name: "机场高对比应急卡",
      badge: "强光易读",
      rationale: "纯黑白大字，在机场强光或昏暗机舱下都能一眼清晰辨认。",
      design: makeDesign({
        template: "high-contrast",
        palette: "graphite",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
  ],

  lifelong: [
    {
      id: "lifelong-01-high-contrast-large",
      profileId: "lifelong",
      rank: 1,
      name: "黑白大字清晰卡",
      badge: "适龄首选",
      rationale: "固定黑白超高对比与加大字号，零多余装饰，久看和打印都轻松。",
      design: makeDesign({
        template: "high-contrast",
        palette: "graphite",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "lifelong-02-zen-serif-sage",
      profileId: "lifelong",
      rank: 2,
      name: "青苔舒雅大字书页",
      badge: "护眼推荐",
      rationale: "柔和青苔纸面降低白屏眩光，宽舒行距如翻阅大字版精装书。",
      design: makeDesign({
        template: "zen-serif",
        palette: "botanical-sage",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "lifelong-03-zen-serif-warm",
      profileId: "lifelong",
      rank: 3,
      name: "暖米宣纸雅读卡",
      badge: "温润纸感",
      rationale: "橡果暖纸搭配沉稳深棕大字，适合晨间一杯茶慢慢读几张词卡。",
      design: makeDesign({
        template: "zen-serif",
        palette: "acorn-warm",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "lifelong-04-zen-serif-noir",
      profileId: "lifelong",
      rank: 4,
      name: "墨韵大字经典卡",
      badge: "极高对比",
      rationale: "米白暖底配曜石深墨大字，比纯白更柔和、比浅灰更锐利。",
      design: makeDesign({
        template: "zen-serif",
        palette: "atelier-noir",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "lifelong-05-editorial-large-midnight",
      profileId: "lifelong",
      rank: 5,
      name: "墨蓝大字杂志卡",
      badge: "干练大方",
      rationale: "简洁大方的杂志排印与大号字体，尊重成人审美、一眼看清主次。",
      design: makeDesign({
        template: "editorial",
        palette: "midnight-ink",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "lifelong-06-travel-notes-large",
      profileId: "lifelong",
      rank: 6,
      name: "大字生活口语卡",
      badge: "日常对话",
      rationale: "清晰分区突出整句生活表达，方便出国探亲或日常交流。",
      design: makeDesign({
        template: "travel-notes",
        palette: "botanical-sage",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "lifelong-07-cornell-large-nordic",
      profileId: "lifelong",
      rank: 7,
      name: "清朗双栏慢读卡",
      badge: "条理分明",
      rationale: "音标、释义与例句各归其位，带音节分段提示帮助准确跟读。",
      design: makeDesign({
        template: "cornell-memo",
        palette: "nordic-slate",
        showSoundCues: true,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "lifelong-08-study-notes-large-warm",
      profileId: "lifelong",
      rank: 8,
      name: "暖纸大字手写笔记",
      badge: "随手记注",
      rationale: "打印后可在底部横线栏用笔写下自己的谐音或生活联想。",
      design: makeDesign({
        template: "study-notes",
        palette: "acorn-warm",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "lifelong-09-montessori-large-sage",
      profileId: "lifelong",
      rank: 9,
      name: "图文舒朗大字卡",
      badge: "看图识义",
      rationale: "保留清爽插画与超大单词字号，园艺、烹饪与兴趣词汇更直观。",
      design: makeDesign({
        template: "montessori",
        palette: "botanical-sage",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
    {
      id: "lifelong-10-boarding-pass-large",
      profileId: "lifelong",
      rank: 10,
      name: "乐游大字出行卡",
      badge: "旅途伴侣",
      rationale: "大号登机牌风情境卡，去世界看看时把常用句装进口袋。",
      design: makeDesign({
        template: "boarding-pass",
        palette: "acorn-warm",
        showSoundCues: false,
        showLetterStamp: false,
        fontScale: "large",
      }),
    },
  ],
};

const ALL_CANDIDATES: readonly AgeCardCandidate[] = Object.values(
  AGE_CARD_CANDIDATES
).flat();

const CANDIDATE_BY_ID = new Map<string, AgeCardCandidate>(
  ALL_CANDIDATES.map((candidate) => [candidate.id, candidate])
);

export function getCandidatesForProfile(
  profileId?: string | null
): readonly AgeCardCandidate[] {
  const profile = getLearningProfile(profileId);
  return AGE_CARD_CANDIDATES[profile.id];
}

export function getCandidateById(id?: string | null): AgeCardCandidate | null {
  if (!id) return null;
  return CANDIDATE_BY_ID.get(id) ?? null;
}

export function isDesignMatchingCandidate(
  design: CardDesignConfig,
  candidate: AgeCardCandidate
): boolean {
  const c = candidate.design;
  return (
    design.template === c.template &&
    design.palette === c.palette &&
    design.fontScale === c.fontScale &&
    design.showSoundCues === c.showSoundCues &&
    design.showLetterStamp === c.showLetterStamp &&
    design.showIpa === c.showIpa &&
    design.showMeaning === c.showMeaning &&
    design.showExample === c.showExample
  );
}

export function findMatchingCandidate(
  profileId: string | null | undefined,
  design: CardDesignConfig
): AgeCardCandidate | null {
  const candidates = getCandidatesForProfile(profileId);
  return (
    candidates.find((candidate) =>
      isDesignMatchingCandidate(design, candidate)
    ) ?? null
  );
}

/** Rich demo WordCardData per profile for instant live interactive previews. */
export const PROFILE_DEMO_CARDS: Record<
  LearningProfileId,
  { topic: string; card: WordCardData }
> = {
  preschool: {
    topic: "Nature & Growth · 自然启蒙",
    card: {
      id: "demo-preschool",
      word: "acorn",
      phoneticUS: "/ˈeɪkɔːrn/",
      phoneticUK: "/ˈeɪkɔːn/",
      ipaVerified: true,
      syllables: heuristicPhonicsSplit("acorn"),
      meaningZh: "橡果 · 小橡子",
      partOfSpeech: "n.",
      exampleEn: "A little acorn grows into a tall oak tree.",
      exampleZh: "一颗小小的橡果会长成参天橡树。",
    },
  },
  school: {
    topic: "Curious Minds · 校园探索",
    card: {
      id: "demo-school",
      word: "discover",
      phoneticUS: "/dɪˈskʌvər/",
      phoneticUK: "/dɪˈskʌvə/",
      ipaVerified: true,
      syllables: heuristicPhonicsSplit("discover"),
      meaningZh: "发现 · 探索",
      partOfSpeech: "v.",
      exampleEn: "We discover something new in science class every week.",
      exampleZh: "我们每周都能在科学课上发现新事物。",
    },
  },
  exam: {
    topic: "Academic Reading · 阅读与写作",
    card: {
      id: "demo-exam",
      word: "perspective",
      phoneticUS: "/pərˈspektɪv/",
      phoneticUK: "/pəˈspektɪv/",
      ipaVerified: true,
      syllables: heuristicPhonicsSplit("perspective"),
      meaningZh: "视角 · 观点 · 洞察力",
      partOfSpeech: "n.",
      exampleEn: "Reading widely offers a fresh perspective on complex issues.",
      exampleZh: "广泛阅读能为复杂问题带来全新的视角。",
    },
  },
  work: {
    topic: "Workplace Fluency · 职场协作",
    card: {
      id: "demo-work",
      word: "collaborate",
      phoneticUS: "/kəˈlæbəreɪt/",
      phoneticUK: "/kəˈlæbəreɪt/",
      ipaVerified: true,
      syllables: heuristicPhonicsSplit("collaborate"),
      meaningZh: "协作 · 共同推进",
      partOfSpeech: "v.",
      exampleEn: "Design and engineering collaborate early to ship clearer products.",
      exampleZh: "设计与工程团队尽早协作，以交付更清晰的产品。",
    },
  },
  travel: {
    topic: "World Explorer · 旅行生活",
    card: {
      id: "demo-travel",
      word: "itinerary",
      phoneticUS: "/aɪˈtɪnəreri/",
      phoneticUK: "/aɪˈtɪnərəri/",
      ipaVerified: true,
      syllables: heuristicPhonicsSplit("itinerary"),
      meaningZh: "行程单 · 旅行计划",
      partOfSpeech: "n.",
      exampleEn: "Could you recommend a quiet café to add to our itinerary?",
      exampleZh: "您能推荐一家安静的咖啡馆加入我们的行程吗？",
    },
  },
  lifelong: {
    topic: "Everyday Joy · 自在乐学",
    card: {
      id: "demo-lifelong",
      word: "serene",
      phoneticUS: "/səˈriːn/",
      phoneticUK: "/səˈriːn/",
      ipaVerified: true,
      syllables: heuristicPhonicsSplit("serene"),
      meaningZh: "宁静的 · 从容安详的",
      partOfSpeech: "adj.",
      exampleEn: "A serene morning walk makes the whole day feel lighter.",
      exampleZh: "一段宁静的晨间散步让整天都格外轻松。",
    },
  },
};
