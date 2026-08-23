export function hintCharge(
  extraCount: number,
  usedHints: number,
  wordsPerHint: number,
) {
  const per = Math.max(1, Math.floor(wordsPerHint));
  const earned = Math.floor(extraCount / per);
  const remainder = extraCount % per;
  const available = Math.max(0, earned - usedHints);
  const progress = available > 0 ? 1 : remainder / per;
  return { earned, remainder, available, progress, wordsPerHint: per };
}
