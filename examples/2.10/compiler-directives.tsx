// file: examples/2.10/compiler-directives.tsx
// Read with show-compiled.mts in infer and annotation mode (Section 2.10.6).

export function OrderBadge({ status }: { status: string }) {
  "use memo"; // opt in: compiled in every mode
  return <b>{status}</b>;
}

export function OrderNote({ note }: { note: string }) {
  return <i>{note}</i>; // no directive: compiled in infer mode only
}

export function LegacyChart({ points }: { points: number[] }) {
  "use no memo"; // TODO(ACME-212): remove once the chart stops mutating `points`
  return <svg>{points.length}</svg>;
}

// What-if (a): the opt-out is not the first statement.
export function LateOptOut({ label }: { label: string }) {
  const text = label.toUpperCase();
  "use no memo";
  return <p>{text}</p>;
}

// What-if (c): a lowercase function that opts in.
export function totalCell(cents: number) {
  "use memo";
  return <td>{cents / 100}</td>;
}
