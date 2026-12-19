export function chunkCardsForA4<T>(cards: T[]): Array<Array<T | null>> {
  const pages: Array<Array<T | null>> = [];
  for (let start = 0; start < cards.length; start += 4) {
    const slice: Array<T | null> = cards.slice(start, start + 4);
    while (slice.length < 4) {
      slice.push(null);
    }
    pages.push(slice);
  }
  return pages;
}

export function mirrorGridForDuplexBack<T>(slots: Array<T | null>): Array<T | null> {
  const [topLeft = null, topRight = null, bottomLeft = null, bottomRight = null] = slots;
  return [topRight, topLeft, bottomRight, bottomLeft];
}
