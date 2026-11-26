// file: acme-orders/web/src/ui/contrast.ts
// The contrast function of Section 2.11.7 (examples/2.11/contrast.ts), copied: WCAG 2.2,
// as defined in Understanding SC 1.4.3 Contrast (Minimum):
// https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html

// One sRGB channel (0-255) to linear light, with the 0.04045 threshold.
function linear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

// Relative luminance of "#rrggbb": 0 for black, 1 for white.
export function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (match === null) throw new Error(`expected #rrggbb, got ${hex}`);
  const [r, g, b] = match.slice(1).map((pair) => linear(Number.parseInt(pair, 16)));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

// (lighter + 0.05) / (darker + 0.05): from 1 (same colour) to 21 (black on white).
// Never rounded here: 4.499 must fail a 4.5 check.
export function contrastRatio(a: string, b: string): number {
  const [darker, lighter] = [relativeLuminance(a), relativeLuminance(b)].sort(
    (x, y) => x - y,
  );
  return (lighter! + 0.05) / (darker! + 0.05);
}
