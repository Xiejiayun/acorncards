export function buildQuizOptions<Card extends { word: string }>(
  cards: readonly Card[],
  targetIndex: number,
): Card[] {
  const target = cards[targetIndex];
  if (!target) return [];

  const seen = new Set<string>();
  const options: Card[] = [];
  for (let offset = 0; offset < cards.length && options.length < 4; offset++) {
    const card = cards[(targetIndex + offset) % cards.length];
    const key = card.word.trim().toLowerCase().replace(/\s+/g, " ");
    if (!key || seen.has(key)) continue;
    seen.add(key);
    options.push(card);
  }
  if (options[0] !== target || options.length < 2) return [];

  const position = (targetIndex + target.word.length + target.word.charCodeAt(0)) % options.length;
  options[0] = options[position];
  options[position] = target;
  return options;
}
