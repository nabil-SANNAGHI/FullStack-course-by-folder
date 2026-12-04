// file: examples/3.4/cheat-sheet.tsx
// Choices for getting data into a server render.

export type DataNeed = {
  usedBy: "one component" | "several components" | "whole page";
  independentOfOthers: boolean;
  slow: boolean;
  changes: "every request" | "on a schedule" | "never";
};

export function pickStrategy(need: DataNeed): string {
  const parts: string[] = [];
  if (need.usedBy !== "one component") parts.push("fetch once, memoized per request");
  if (!need.independentOfOthers) parts.push("await in dependency order");
  if (need.independentOfOthers) parts.push("Promise.all");
  if (need.slow) parts.push("Suspense boundary around the awaiting child");
  if (need.changes === "every request") parts.push("cache: no-store or a dynamic API");
  if (need.changes === "on a schedule") parts.push("next.revalidate: n");
  if (need.changes === "never") parts.push("cache: force-cache");
  return parts.join("; ");
}
