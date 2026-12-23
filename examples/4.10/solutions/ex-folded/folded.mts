// file: examples/4.10/solutions/ex-folded/folded.mts
// Solution of exercise 3 (Sections 4.10.4, 4.10.12): walk down the tree, add paths up.
export interface Node {
  readonly id: number;
  readonly callFrame: { readonly functionName: string };
  readonly children?: readonly number[];
}
export interface Profile {
  readonly nodes: readonly Node[];
  readonly samples: readonly number[]; // a node id per sample
  readonly timeDeltas: readonly number[]; // microseconds before each sample
}

export function foldedLines(profile: Profile): string[] {
  const self = new Map<number, number>();
  profile.samples.forEach((id, i) => {
    self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i + 1] ?? 0));
  });
  const byId = new Map(profile.nodes.map((node) => [node.id, node]));
  const lines = new Map<string, number>();
  const walk = (id: number, path: readonly string[]): void => {
    const node = byId.get(id);
    if (node === undefined) return;
    const name = node.callFrame.functionName || "(anonymous)";
    const here = name === "(root)" ? path : [...path, name];
    const weight = self.get(id) ?? 0;
    if (weight > 0 && here.length > 0) {
      const stack = here.join(";");
      lines.set(stack, (lines.get(stack) ?? 0) + weight);
    }
    for (const child of node.children ?? []) walk(child, here);
  };
  const root = profile.nodes[0];
  if (root !== undefined) walk(root.id, []);
  return [...lines].sort(([a], [b]) => (a < b ? -1 : 1)).map(([s, w]) => `${s} ${w}`);
}
