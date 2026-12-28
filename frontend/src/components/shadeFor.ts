/** The weaker the skill, the darker its cell, in the same shades as the study's own table. */
export function shadeFor(share: number): string {
  if (share >= 0.95) return "text-muted";
  if (share >= 0.8) return "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100";
  if (share >= 0.65) return "bg-amber-200 text-amber-950 dark:bg-amber-900 dark:text-amber-50";
  if (share >= 0.5) return "bg-orange-300 text-orange-950 dark:bg-orange-800 dark:text-orange-50";
  return "bg-orange-400 text-orange-950 dark:bg-orange-700 dark:text-white";
}
