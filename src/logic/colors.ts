// Picks the text colour that can be read on a background: white if it is clear enough, else dark.

function brightness(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [light, dark] = [brightness(a), brightness(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

export function textOn(background: string, ink: string): string {
  return contrast(background, '#FFFFFF') >= 4.5 ? '#FFFFFF' : ink;
}

// Mixes a colour with white. 0 keeps it as it is, 1 makes it white.
export function lighter(hex: string, amount: number): string {
  const mixed = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(value + (255 - value) * amount).toString(16).padStart(2, '0');
  });
  return `#${mixed.join('')}`;
}
