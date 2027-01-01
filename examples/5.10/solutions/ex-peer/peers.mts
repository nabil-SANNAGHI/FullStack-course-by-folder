// file: examples/5.10/solutions/ex-peer/peers.mts
// Solution of examples/5.10/exercises/ex-peer/peers.mts: a cut peer-range check
// (Section 5.10.9). The node-semver package does the full job.
const parse = (version: string): number[] => version.split(".").map(Number);

function compare(a: number[], b: number[]): number {
  for (let i = 0; i < 3; i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

function accepts(comparator: string, version: number[]): boolean {
  const match = /^(\^|~|>=|<)?(\d+\.\d+\.\d+)$/.exec(comparator);
  if (match === null) throw new RangeError(`not a comparator: ${comparator}`);
  const operator = match[1] ?? "";
  const base = parse(match[2] as string);
  if (operator === ">=") return compare(version, base) >= 0;
  if (operator === "<") return compare(version, base) < 0;
  if (operator === "") return compare(version, base) === 0;
  const upper = operator === "~"
    ? [base[0] as number, (base[1] as number) + 1, 0]
    : [(base[0] as number) + 1, 0, 0];
  return compare(version, base) >= 0 && compare(version, upper) < 0;
}

export function satisfies(range: string, version: string): boolean {
  const wanted = parse(version);
  return range.split("||").some((alternative) =>
    alternative.trim().split(/\s+/).every((comparator) => accepts(comparator, wanted)));
}

export function blockers(
  peers: Record<string, string>, installed: Record<string, string>,
): string[] {
  return Object.entries(peers)
    .filter(([name, range]) => {
      const version = installed[name];
      return version !== undefined && !satisfies(range, version);
    })
    .map(([name]) => name);
}
