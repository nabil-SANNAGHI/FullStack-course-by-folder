// file: examples/5.10/solutions/ex-profile/profile.mts
// Solution of examples/5.10/exercises/ex-profile/profile.mts: the self time of a
// `--cpu-prof` profile by package (Section 5.10.7).
export interface CpuProfile {
  nodes: { id: number; callFrame: { url: string } }[];
  samples: number[];
  timeDeltas: number[];
}

const NOT_PACKAGES = ["node internals", "(native, gc, idle)", "this program"];

function bucket(url: string): string {
  const match = /node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(url);
  if (match !== null) return match[1] as string;
  if (url.startsWith("node:")) return "node internals";
  return url === "" ? "(native, gc, idle)" : "this program";
}

export function selfTime(profile: CpuProfile): [string, number][] {
  const urls = new Map(profile.nodes.map((n) => [n.id, n.callFrame.url] as const));
  const total = new Map<string, number>();
  profile.samples.forEach((id, i) => {
    const name = bucket(urls.get(id) ?? "");
    total.set(name, (total.get(name) ?? 0) + (profile.timeDeltas[i] ?? 0));
  });
  return [...total].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}

export function culprit(profile: CpuProfile): string | undefined {
  return selfTime(profile).find(([name]) => !NOT_PACKAGES.includes(name))?.[0];
}
