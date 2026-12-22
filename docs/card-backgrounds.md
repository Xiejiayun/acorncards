# 词卡背景

打开至少有一张词卡的项目，在「样式工坊 → 词卡背景」选择一款底纸。背景随项目自动保存，在翻卡点读、PNG 词卡、A4 单面和双面词卡上生效。复制项目也会保留选择。切换背景不会改动单词插画，不需要配置生图服务。

![极简杂志版式实卡，从左至右为橡果林间、浅海拾贝、晴空纸鸢](card-backgrounds-preview.webp)

| 无字底图（1242 × 1656） | 图案 | 示例搭配 |
| --- | --- | --- |
| [橡果林间](../public/card-backgrounds/acorn-grove.webp) | 橡树枝叶、橡果和蕨叶 | 橡果奶油 |
| [浅海拾贝](../public/card-backgrounds/shell-bay.webp) | 浪花、贝壳和浅色沙滩 | 晴空云朵 |
| [晴空纸鸢](../public/card-backgrounds/kite-sky.webp) | 红黄纸鸢和浅蓝云朵 | 橡果奶油 |

旧项目沿用「版式默认」，选回这一项即可恢复原版式的装饰。「大字清晰卡」始终使用白底，切换到其他版式后会重新显示所选背景。

<details>
<summary>制作同系列背景</summary>

每张使用共用提示词和对应的主题提示词，分开生成 3:4 竖版底图。检查留白后，将整图压缩为 WebP，并裁出能看清主题的 132 × 132 像素缩略图，分别保存为 `public/card-backgrounds/<id>.webp` 和 `<id>-thumb.webp`。

## 共用提示词

Portrait 3:4 full-bleed watercolor stationery background for a bilingual vocabulary flashcard. One flat, straight-on digital artwork, edge to edge. Delicate dry-brush edges, translucent pigment pools, restrained natural colors and a hint of cold-pressed paper tooth. Leave the central 76% of the width completely clear, near-white and even from top to bottom for typesetting and a separate illustration. Place tiny, recognizable painted details primarily in two diagonally opposite outer corners, with one or two lighter counterpoints along the side edges. Keep all four margins airy and disconnected, never a continuous border. No text, letters, numbers, symbols, logos, watermarks, labels, boxes, rules, shadows, frames, desk, card mockup or collage. No large subject in the middle.

## 橡果林间 · `acorn-grove.webp`

A small oak twig entering from the upper left with two lobed sage-green leaves and a honey-brown acorn in a stippled cap. In the lower right, a second acorn resting among a few fern tips and flecks of warm ochre. A single pale falling leaf touches the far right margin. Soft almond-white paper. Gentle woodland sketchbook illustration, autumn morning light.

## 浅海拾贝 · `shell-bay.webp`

A delicate apricot scallop shell half buried in a crescent of pale sand at the lower left. Fine sea-glass turquoise wavelets with white paper glints slip in from the upper right; a few small bubbles and two dusty blue pebbles at the far edge balance the shell. Cool pearl-white paper. Coastal field journal, transparent salt blooms in the washes. No horizon or full seascape.

## 晴空纸鸢 · `kite-sky.webp`

A miniature coral and butter-yellow diamond kite in the upper right corner with two tiny ribbon bows on a fine curving tail that stays close to the right edge. At the opposite lower left corner, a loose bank of pale cornflower-blue cloud shadows with peach-lit scalloped tops. A wisp of sky blue just touches the upper left margin. Porcelain-white paper, breezy spring afternoon, weightless and quiet. No sky fill or sun disk.

## 验收

- 先检查原图：没有伪文字、硬边框或居中主体。
- 分别检查带插画、纯文字、长例句和双面打印。装饰不能影响标题、音标、释义和例句；「大字清晰卡」保持白底。
- 检查「样式工坊」缩略图与选中状态、刷新和复制项目后的选择、学习翻面、PNG 和双面 PDF。切换回「版式默认」应恢复原有卡面。

</details>
