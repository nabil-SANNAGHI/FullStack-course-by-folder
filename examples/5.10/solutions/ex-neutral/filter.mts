// file: examples/5.10/solutions/ex-neutral/filter.mts
// Solution of examples/5.10/exercises/ex-neutral/filter.mts: the neutral filter's
// `catch` (Section 5.10.5).
export interface Adapter {
  setHeader(response: unknown, name: string, value: string): void;
  reply(response: unknown, body: unknown, status?: number): void;
}
export interface Fault {
  getStatus(): number;
}

export function neutralCatch(adapter: Adapter, failure: Fault, response: unknown): void {
  const status = failure.getStatus();
  adapter.setHeader(response, "x-by", "neutral");
  adapter.reply(response, { error: { code: `HTTP_${status}` } }, status);
}
