// file: examples/2.10/audit/LegacyChart.tsx
export function LegacyChart({ points }: { points: number[] }) {
  "use no memo"; // TODO(ACME-212): remove once the chart stops mutating `points`
  return <svg>{points.length}</svg>;
}
