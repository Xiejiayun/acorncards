import type { StarterCardSeed } from "@/lib/vocab/starterPacks";

type SeedTuple = [word: string, meaning: string, part: string, example: string, translation: string, subject: string];

function cards(rows: SeedTuple[]): StarterCardSeed[] {
  return rows.map(([word, meaningZh, partOfSpeech, exampleEn, exampleZh, imagePromptSubject]) => ({ word, meaningZh, partOfSpeech, exampleEn, exampleZh, imagePromptSubject }));
}

export const EXTENDED_PACK_CONTENT = [
  { id: "school-day", items: cards([
    ["classroom", "教室", "n.", "Our classroom has a small reading corner.", "我们的教室有一个小小的阅读角。", "a bright classroom with desks and a reading corner"],
    ["library", "图书馆", "n.", "I borrow a book from the library.", "我从图书馆借一本书。", "library shelves with books and a reading desk"],
    ["subject", "学科", "n.", "Science is my favorite subject at school.", "科学是我在学校最喜欢的学科。", "school books beside a globe and a small science model"],
    ["practice", "练习", "v.", "We practice speaking English with a partner.", "我们和同伴一起练习说英语。", "two students practising a conversation at a desk"],
    ["question", "问题", "n.", "Please ask a question if you need help.", "如果你需要帮助，请提问。", "a student raising a hand in class"],
    ["together", "一起", "adv.", "We work together to finish the project.", "我们一起合作完成这个项目。", "students building a simple model together"],
    ["discover", "发现", "v.", "We discover new things in science class.", "我们在科学课上发现新事物。", "a student examining a leaf through a magnifying glass"],
    ["homework", "家庭作业", "n.", "I finish my homework before dinner.", "我在晚餐前完成家庭作业。", "an open exercise book and pencils on a tidy desk"],
  ]) },
  { id: "reading-writing", items: cards([
    ["evidence", "证据；依据", "n.", "The report provides clear evidence to support the argument.", "这份报告提供了明确的证据来支持这一论点。", "a report with a magnifying glass and reference books"],
    ["perspective", "观点；视角", "n.", "Reading widely helps us understand a different perspective.", "广泛阅读有助于我们理解不同的视角。", "two people observing the same sculpture from different angles"],
    ["analyze", "分析", "v.", "We need to analyze the results before drawing a conclusion.", "我们需要先分析结果，再得出结论。", "a researcher examining charts on a desk"],
    ["contrast", "对比", "v.", "The essay contrasts city life with life in the countryside.", "这篇文章将城市生活与乡村生活作对比。", "a city skyline beside a peaceful rural landscape"],
    ["significant", "重要的；显著的", "adj.", "Regular practice can make a significant difference to your progress.", "经常练习能让你的进步有显著的变化。", "a staircase with a noticeable step upward"],
    ["approach", "方法", "n.", "This approach helps students solve the problem more independently.", "这种方法帮助学生更加独立地解决问题。", "a clear path through a simple maze"],
    ["consequence", "结果；后果", "n.", "The article explains one possible consequence of the new policy.", "这篇文章解释了新政策可能带来的一种结果。", "a row of falling dominoes showing cause and effect"],
    ["conclusion", "结论", "n.", "The conclusion summarizes the main ideas of the essay.", "结论概括了这篇文章的主要观点。", "neatly arranged notes ending in a finished document"],
  ]) },
  { id: "workplace-essentials", items: cards([
    ["agenda", "议程", "n.", "Could you share the agenda before our meeting tomorrow?", "你能在明天开会前分享一下议程吗？", "a meeting notebook beside a laptop and coffee"],
    ["deadline", "截止日期", "n.", "We need to agree on a realistic deadline for this project.", "我们需要为这个项目商定一个切实可行的截止日期。", "a calendar with one date marked beside a clock"],
    ["feedback", "反馈", "n.", "Thank you for your helpful feedback on the proposal.", "感谢你对这份提案提出的有用反馈。", "two colleagues reviewing a document together"],
    ["priority", "优先事项", "n.", "Improving the customer experience is our main priority this month.", "改善客户体验是我们这个月的首要任务。", "a neatly ordered stack of task cards with one highlighted"],
    ["clarify", "澄清；说明", "v.", "Could you clarify what you mean by the final requirement?", "你能说明一下最后一项要求的意思吗？", "two colleagues discussing a project plan"],
    ["collaborate", "合作", "v.", "Our teams will collaborate on the new product launch.", "我们的团队将合作开展新产品发布工作。", "colleagues working together around a table"],
    ["proposal", "提案；建议", "n.", "I will send you the revised proposal this afternoon.", "我今天下午会把修改后的提案发给你。", "a polished document beside a laptop"],
    ["confirm", "确认", "v.", "Please confirm whether you can attend the meeting on Friday.", "请确认你是否能参加周五的会议。", "a person checking an appointment on a calendar"],
  ]) },
  { id: "travel-essentials", items: cards([
    ["reservation", "预订", "n.", "I have a reservation under the name Chen.", "我用陈这个姓氏预订了。", "a hotel reception desk with a room key"],
    ["departure", "出发；离开", "n.", "What time is the departure for this flight?", "这个航班什么时候起飞？", "an airplane ready to leave an airport gate"],
    ["luggage", "行李", "n.", "Where can I leave my luggage?", "我可以把行李寄存在哪里？", "a travel suitcase with a carry-on bag"],
    ["direction", "方向", "n.", "Is this the right direction for the station?", "去车站是这个方向吗？", "a traveler consulting a map at a crossroads"],
    ["menu", "菜单", "n.", "Could I see the menu, please?", "请给我看一下菜单好吗？", "an open restaurant menu beside a plate and cutlery"],
    ["receipt", "收据；小票", "n.", "Could I have a receipt, please?", "请给我一张收据好吗？", "a shop counter with a paper receipt and a shopping bag"],
    ["platform", "站台", "n.", "Which platform does the train leave from?", "这班火车从哪个站台出发？", "a train waiting beside a railway platform"],
    ["recommend", "推荐", "v.", "What local dish would you recommend?", "你会推荐哪一道当地菜？", "a restaurant server presenting a local dish"],
  ]) },
  { id: "everyday-joy", items: cards([
    ["garden", "花园", "n.", "I enjoy working in the garden.", "我喜欢在花园里忙碌。", "a peaceful garden with flowers and gardening tools"],
    ["neighbor", "邻居", "n.", "My neighbor is very friendly.", "我的邻居非常友好。", "two adult neighbors greeting each other near their homes"],
    ["healthy", "健康的", "adj.", "A daily walk helps me stay healthy.", "每天散步帮助我保持健康。", "adults enjoying a gentle walk through a park"],
    ["appointment", "预约", "n.", "I have an appointment at ten.", "我预约了十点钟。", "an appointment calendar beside a small clock"],
    ["hobby", "爱好", "n.", "Photography is my favorite hobby.", "摄影是我最喜欢的爱好。", "a camera beside a photo album"],
    ["comfortable", "舒适的", "adj.", "This chair is very comfortable.", "这把椅子非常舒适。", "a comfortable armchair with a soft cushion"],
    ["weekend", "周末", "n.", "We visit our friends at the weekend.", "我们周末去看望朋友。", "a relaxed group of adult friends sharing tea"],
    ["remember", "记得", "v.", "I remember our trip to the lake.", "我记得我们去湖边的旅行。", "a person looking at a photograph of a lake"],
  ]) },
];
