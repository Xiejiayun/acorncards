import { STARTER_PACK_CATALOG, type StarterPackSummary } from "@/lib/vocab/starterPackCatalog";
import { EXTENDED_PACK_CONTENT } from "@/lib/vocab/extendedPacks";

export interface StarterCardSeed {
  word: string;
  meaningZh: string;
  partOfSpeech: string;
  exampleEn: string;
  exampleZh: string;
  imagePromptSubject: string;
}

export interface StarterPackDefinition extends StarterPackSummary {
  items: StarterCardSeed[];
}

const PACK_CONTENT: { id: string; items: StarterCardSeed[] }[] = [
  {
    id: "fruits",
    items: [
      {
        word: "apple",
        meaningZh: "苹果",
        partOfSpeech: "n.",
        exampleEn: "This red apple is sweet!",
        exampleZh: "这个红苹果好甜呀！",
        imagePromptSubject:
          "a single plump shiny red apple with a tiny fresh green leaf and soft rosy watercolor highlights, centered composition",
      },
      {
        word: "banana",
        meaningZh: "香蕉",
        partOfSpeech: "n.",
        exampleEn: "I eat a yellow banana.",
        exampleZh: "我吃一根黄香蕉。",
        imagePromptSubject:
          "a cheerful curved golden-yellow banana with soft watercolor shading and a tiny green stem tip, centered composition",
      },
      {
        word: "grape",
        meaningZh: "葡萄",
        partOfSpeech: "n.",
        exampleEn: "Look at the purple grapes!",
        exampleZh: "看这串紫色的葡萄！",
        imagePromptSubject:
          "a plump bunch of glossy purple watercolor grapes with a curling vine leaf, centered composition",
      },
      {
        word: "peach",
        meaningZh: "桃子",
        partOfSpeech: "n.",
        exampleEn: "The pink peach smells nice.",
        exampleZh: "粉粉的桃子闻起来真香。",
        imagePromptSubject:
          "a rosy blush-pink fuzzy peach with two dainty green leaves painted in warm watercolor, centered composition",
      },
      {
        word: "pear",
        meaningZh: "梨",
        partOfSpeech: "n.",
        exampleEn: "A juicy green pear for you.",
        exampleZh: "送你一个多汁的绿梨。",
        imagePromptSubject:
          "a gentle green-gold pear with tiny freckles and a brown stem with one leaf, soft watercolor illustration, centered",
      },
      {
        word: "orange",
        meaningZh: "橙子",
        partOfSpeech: "n.",
        exampleEn: "This orange is round and bright.",
        exampleZh: "这个橙子又圆又亮。",
        imagePromptSubject:
          "a warm tangerine orange with a fresh green leaf and gentle watercolor stippling texture, centered composition",
      },
      {
        word: "strawberry",
        meaningZh: "草莓",
        partOfSpeech: "n.",
        exampleEn: "The strawberry is red and sweet.",
        exampleZh: "草莓又红又甜。",
        imagePromptSubject:
          "a plump heart-shaped ruby red strawberry with tiny golden seeds and ruffled green leaf cap, soft watercolor, centered",
      },
      {
        word: "watermelon",
        meaningZh: "西瓜",
        partOfSpeech: "n.",
        exampleEn: "Cool watermelon in summer!",
        exampleZh: "夏天吃冰凉的西瓜！",
        imagePromptSubject:
          "a juicy triangular slice of pink-red watermelon with tiny black seeds and striped green rind, soft watercolor, centered",
      },
    ],
  },
  {
    id: "woodland-animals",
    items: [
      {
        word: "rabbit",
        meaningZh: "兔子",
        partOfSpeech: "n.",
        exampleEn: "The little rabbit hops so high!",
        exampleZh: "小兔子跳得真高呀！",
        imagePromptSubject:
          "an adorable fluffy grey-cream baby rabbit leaping joyfully with long soft pink ears, hand-painted watercolor, centered",
      },
      {
        word: "bear",
        meaningZh: "小熊",
        partOfSpeech: "n.",
        exampleEn: "A warm brown bear gives a hug.",
        exampleZh: "暖暖的小棕熊给你一个抱抱。",
        imagePromptSubject:
          "a gentle round storybook brown bear cub wearing a tiny knitted forest green scarf, watercolor illustration, centered",
      },
      {
        word: "fox",
        meaningZh: "狐狸",
        partOfSpeech: "n.",
        exampleEn: "The orange fox has a fluffy tail.",
        exampleZh: "橘色小狐狸有蓬松的大尾巴。",
        imagePromptSubject:
          "a friendly little rust-orange woodland fox sitting curled with its fluffy white-tipped tail, warm watercolor, centered",
      },
      {
        word: "squirrel",
        meaningZh: "松鼠",
        partOfSpeech: "n.",
        exampleEn: "The squirrel loves little acorns.",
        exampleZh: "小松鼠最喜欢小橡果了。",
        imagePromptSubject:
          "a sweet chestnut-brown woodland squirrel holding a tiny acorn with both paws, hand-painted storybook watercolor, centered",
      },
      {
        word: "owl",
        meaningZh: "猫头鹰",
        partOfSpeech: "n.",
        exampleEn: "The wise owl blinks at night.",
        exampleZh: "可爱的猫头鹰在夜晚眨眼睛。",
        imagePromptSubject:
          "a chubby baby owl with soft caramel-cream speckled feathers perched on a tiny oak twig, warm watercolor, centered",
      },
      {
        word: "deer",
        meaningZh: "小鹿",
        partOfSpeech: "n.",
        exampleEn: "The spotted deer walks softly.",
        exampleZh: "梅花小鹿轻轻地走着。",
        imagePromptSubject:
          "a gentle baby fawn deer with white spots and big warm dark eyes, storybook watercolor illustration, centered",
      },
      {
        word: "hedgehog",
        meaningZh: "刺猬",
        partOfSpeech: "n.",
        exampleEn: "A tiny hedgehog finds an apple.",
        exampleZh: "小刺猬找到了一颗苹果。",
        imagePromptSubject:
          "a cute round baby hedgehog with soft warm brown quills and a tiny pink nose, watercolor picture book style, centered",
      },
      {
        word: "duck",
        meaningZh: "小鸭子",
        partOfSpeech: "n.",
        exampleEn: "The yellow duck swims happily.",
        exampleZh: "小黄鸭开心地游泳。",
        imagePromptSubject:
          "an adorable sunny yellow baby duckling with fluffy downy feathers and orange webbed feet, soft watercolor, centered",
      },
    ],
  },
  {
    id: "vehicles",
    items: [
      {
        word: "car",
        meaningZh: "小汽车",
        partOfSpeech: "n.",
        exampleEn: "Beep beep! Here comes the red car.",
        exampleZh: "嘀嘀！红色小汽车来啦。",
        imagePromptSubject:
          "a charming vintage rounded toy-like red family car in warm hand-painted watercolor, side view, centered composition",
      },
      {
        word: "bus",
        meaningZh: "巴士",
        partOfSpeech: "n.",
        exampleEn: "The yellow bus goes to school.",
        exampleZh: "黄色校车去学校啦。",
        imagePromptSubject:
          "a cheerful rounded warm yellow storybook school bus with friendly windows, soft watercolor illustration, centered",
      },
      {
        word: "train",
        meaningZh: "小火车",
        partOfSpeech: "n.",
        exampleEn: "Choo-choo goes the little train!",
        exampleZh: "呜呜——小火车开动啦！",
        imagePromptSubject:
          "a cozy retro forest-green and warm-red steam locomotive train puffing tiny soft cotton clouds, watercolor, centered",
      },
      {
        word: "plane",
        meaningZh: "飞机",
        partOfSpeech: "n.",
        exampleEn: "The plane flies above the clouds.",
        exampleZh: "飞机在云朵上面飞翔。",
        imagePromptSubject:
          "a friendly chunky storybook propeller airplane in sky-blue and cream colors with tiny puffy clouds, watercolor, centered",
      },
      {
        word: "ship",
        meaningZh: "轮船",
        partOfSpeech: "n.",
        exampleEn: "The white ship sails on the sea.",
        exampleZh: "白色轮船在大海上航行。",
        imagePromptSubject:
          "a charming cream and navy sailboat ship gently floating on tiny soft blue watercolor ripples, centered composition",
      },
      {
        word: "rocket",
        meaningZh: "火箭",
        partOfSpeech: "n.",
        exampleEn: "Zoom! The rocket flies to space.",
        exampleZh: "嗖！火箭飞向太空啦。",
        imagePromptSubject:
          "a cute rounded retro storybook red-and-cream space rocket with a round porthole and warm golden stars, watercolor, centered",
      },
    ],
  },
  {
    id: "ocean-friends",
    items: [
      {
        word: "whale",
        meaningZh: "鲸鱼",
        partOfSpeech: "n.",
        exampleEn: "The blue whale says hello!",
        exampleZh: "大蓝鲸在打招呼呢！",
        imagePromptSubject:
          "a gentle smiling pastel slate-blue baby whale with a tiny playful water spout, hand-painted watercolor, centered",
      },
      {
        word: "dolphin",
        meaningZh: "海豚",
        partOfSpeech: "n.",
        exampleEn: "The dolphin jumps in the waves.",
        exampleZh: "小海豚在浪花里跳跃。",
        imagePromptSubject:
          "a joyful soft grey-blue baby dolphin arching gracefully with tiny watercolor droplets, centered composition",
      },
      {
        word: "turtle",
        meaningZh: "海龟",
        partOfSpeech: "n.",
        exampleEn: "The green turtle swims slowly.",
        exampleZh: "小绿海龟慢慢地游着。",
        imagePromptSubject:
          "a cute friendly baby sea turtle with a sage-green patterned shell swimming gently, soft watercolor, centered",
      },
      {
        word: "crab",
        meaningZh: "螃蟹",
        partOfSpeech: "n.",
        exampleEn: "The little crab walks sideways.",
        exampleZh: "小螃蟹横着走路。",
        imagePromptSubject:
          "a cheerful coral-orange baby crab with tiny round claws and warm friendly eyes, storybook watercolor, centered",
      },
      {
        word: "octopus",
        meaningZh: "章鱼",
        partOfSpeech: "n.",
        exampleEn: "The pink octopus has eight arms.",
        exampleZh: "粉色小章鱼有八条触手。",
        imagePromptSubject:
          "an adorable pastel peach-pink baby octopus with curly tentacles and a sweet smile, warm watercolor, centered",
      },
      {
        word: "penguin",
        meaningZh: "企鹅",
        partOfSpeech: "n.",
        exampleEn: "The baby penguin loves snow.",
        exampleZh: "小企鹅最喜欢下雪天。",
        imagePromptSubject:
          "a fluffy round baby penguin with soft slate-grey feathers and a warm yellow scarf, storybook watercolor, centered",
      },
    ],
  },
  {
    id: "yummy-food",
    items: [
      {
        word: "cake",
        meaningZh: "蛋糕",
        partOfSpeech: "n.",
        exampleEn: "Happy birthday! Eat the cake.",
        exampleZh: "生日快乐！一起吃蛋糕吧。",
        imagePromptSubject:
          "a charming single slice of fluffy strawberry cream birthday cake with one tiny candle, soft watercolor, centered",
      },
      {
        word: "bread",
        meaningZh: "面包",
        partOfSpeech: "n.",
        exampleEn: "Warm bread smells so good.",
        exampleZh: "热呼呼的面包好香呀。",
        imagePromptSubject:
          "a golden crusty hand-painted watercolor loaf of artisan storybook bread with gentle flour dusting, centered",
      },
      {
        word: "milk",
        meaningZh: "牛奶",
        partOfSpeech: "n.",
        exampleEn: "Drink a glass of fresh milk.",
        exampleZh: "喝一杯新鲜的牛奶。",
        imagePromptSubject:
          "a cute vintage glass milk bottle with a pastel blue paper cap and straw, warm watercolor illustration, centered",
      },
      {
        word: "cheese",
        meaningZh: "奶酪",
        partOfSpeech: "n.",
        exampleEn: "The little mouse likes cheese.",
        exampleZh: "小老鼠喜欢吃奶酪。",
        imagePromptSubject:
          "a cozy sunny-yellow wedge of Swiss cheese with soft round holes in warm watercolor texture, centered",
      },
      {
        word: "cookie",
        meaningZh: "曲奇饼干",
        partOfSpeech: "n.",
        exampleEn: "A sweet cookie for snack time.",
        exampleZh: "点心时间吃一块甜曲奇。",
        imagePromptSubject:
          "a round golden baked chocolate-chip cookie with cozy crumbly watercolor edges, centered composition",
      },
      {
        word: "honey",
        meaningZh: "蜂蜜",
        partOfSpeech: "n.",
        exampleEn: "Golden honey is sweet and warm.",
        exampleZh: "金黄的蜂蜜香甜温暖。",
        imagePromptSubject:
          "a cute round glass jar of amber-gold honey with a wooden dipper and a tiny bumblebee, storybook watercolor, centered",
      },
    ],
  },
  {
    id: "nature-weather",
    items: [
      {
        word: "sun",
        meaningZh: "太阳",
        partOfSpeech: "n.",
        exampleEn: "The warm sun shines today!",
        exampleZh: "今天温暖的太阳照耀着！",
        imagePromptSubject:
          "a friendly glowing golden watercolor sun with soft painterly warm rays and a gentle storybook face, centered",
      },
      {
        word: "moon",
        meaningZh: "月亮",
        partOfSpeech: "n.",
        exampleEn: "Good night, little yellow moon.",
        exampleZh: "晚安，弯弯的小月亮。",
        imagePromptSubject:
          "a cozy butter-yellow crescent moon nestled with tiny soft golden watercolor stars, storybook illustration, centered",
      },
      {
        word: "cloud",
        meaningZh: "云朵",
        partOfSpeech: "n.",
        exampleEn: "A fluffy cloud floats in the sky.",
        exampleZh: "一朵蓬松的云飘在天上。",
        imagePromptSubject:
          "a plump fluffy ivory-and-pastel-blue watercolor cloud with soft dreamy edges, centered composition",
      },
      {
        word: "rain",
        meaningZh: "雨",
        partOfSpeech: "n.",
        exampleEn: "Pitter-patter goes the gentle rain.",
        exampleZh: "淅沥沥，下起了温柔的小雨。",
        imagePromptSubject:
          "a cute pastel yellow umbrella under tiny shimmering blue watercolor raindrops, storybook illustration, centered",
      },
      {
        word: "rainbow",
        meaningZh: "彩虹",
        partOfSpeech: "n.",
        exampleEn: "Look! A bright rainbow appears.",
        exampleZh: "快看！一道美丽的彩虹出现了。",
        imagePromptSubject:
          "a soft pastel watercolor rainbow arching gently between two fluffy cream clouds, centered composition",
      },
      {
        word: "tree",
        meaningZh: "大树",
        partOfSpeech: "n.",
        exampleEn: "Birds sing in the green tree.",
        exampleZh: "小鸟在绿树上唱歌。",
        imagePromptSubject:
          "a lush storybook oak tree with warm layered sage-green watercolor foliage and a sturdy brown trunk, centered",
      },
    ],
  },
  ...EXTENDED_PACK_CONTENT,
];

export const STARTER_PACKS: readonly StarterPackDefinition[] = PACK_CONTENT.map((pack) => {
  const summary = STARTER_PACK_CATALOG.find((item) => item.id === pack.id);
  if (!summary) throw new Error(`Missing starter pack metadata: ${pack.id}`);
  return { ...summary, items: pack.items };
});

const STARTER_CARD_BY_WORD = new Map(
  STARTER_PACKS.flatMap((pack) => pack.items).map((card) => [card.word.toLowerCase(), card])
);

export function getStarterCardByWord(word: string): StarterCardSeed | undefined {
  return STARTER_CARD_BY_WORD.get(word.trim().toLowerCase());
}

export function getStarterPackById(
  id: string
): StarterPackDefinition | undefined {
  return STARTER_PACKS.find((p) => p.id === id);
}
