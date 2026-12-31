// Which way a sentence is written, from its first letter: "12 books" or «كتاب 12».
// This lets an English name sit correctly inside the Arabic app, and the other way round.
export function writingDirection(text: string, fallback: 'rtl' | 'ltr'): 'rtl' | 'ltr' {
  const first = text.match(/\p{L}/u)?.[0];
  if (!first) return fallback;
  return /[\u0590-\u08FF\uFB1D-\uFEFC]/.test(first) ? 'rtl' : 'ltr';
}

// Joins small pieces like "Done · First job". The invisible marks keep each piece
// whole and in order, even when one is Arabic and the next is English.
export function joinParts(parts: string[], direction: 'rtl' | 'ltr'): string {
  const mark = direction === 'rtl' ? '\u200F' : '\u200E';
  return parts.map((part) => `\u2068${part}\u2069`).join(` ${mark}· `);
}
