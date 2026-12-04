// file: examples/3.3/cheat-sheet.tsx
// Decision procedure for the four UI slots of a segment.

export const uiSlotRules = [
  "Chrome that must survive navigation -> layout.tsx in that segment",
  "Whole segment slow -> loading.tsx at that segment",
  "Two independent slow regions -> <Suspense> inside the page",
  "Render error at request time -> error.tsx, marked 'use client', below the chrome",
  "Known miss (lookup returns nothing) -> notFound() + nearest not-found.tsx",
  "Parallel slot parent page -> default.tsx in every @slot folder",
] as const;

export function chooseSlot(input: {
  slowParts: number;
  mayThrow: boolean;
  mayMiss: boolean;
}): string[] {
  const slots: string[] = [];
  if (input.slowParts === 1) slots.push("loading.tsx");
  if (input.slowParts > 1) slots.push("Suspense x" + input.slowParts);
  if (input.mayThrow) slots.push("error.tsx (client)");
  if (input.mayMiss) slots.push("not-found.tsx");
  return slots;
}
