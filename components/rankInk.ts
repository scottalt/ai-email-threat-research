// The original low tiers use dark greens that disappear on the office glass.
export function rankInk(color: string) {
  if (color === '#003a0e') return 'var(--rank-bronze, #003a0e)';
  if (color === '#00aa28') return 'var(--rank-silver, #00aa28)';
  return color;
}
