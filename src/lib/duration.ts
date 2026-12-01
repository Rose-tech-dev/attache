/** Current 1-indexed week of a placement, capped at its total duration. */
export function getCurrentWeekNumber(startDate: Date, totalWeeks: number): number {
  const elapsedDays = Math.max(0, Math.floor((Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
  return Math.min(totalWeeks, Math.floor(elapsedDays / 7) + 1);
}

export function formatPlacementDuration(startDate: Date, endDate: Date | null): string {
  const end = endDate ?? new Date();
  const totalDays = Math.max(0, Math.floor((end.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
  const weeks = Math.floor(totalDays / 7);
  const days = totalDays % 7;

  const parts: string[] = [];
  if (weeks > 0) parts.push(`${weeks} week${weeks === 1 ? "" : "s"}`);
  if (days > 0 || parts.length === 0) parts.push(`${days} day${days === 1 ? "" : "s"}`);

  const label = parts.join(", ");
  return endDate ? `${label} (completed)` : `${label} so far`;
}
