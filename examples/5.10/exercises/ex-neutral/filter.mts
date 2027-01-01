// file: examples/5.10/exercises/ex-neutral/filter.mts
// Exercise: the neutral filter (Section 5.10.5). Edit `neutralCatch` until
// `node examples/5.10/exercises/ex-neutral/check-neutral.mts` passes.
export interface Adapter {
  setHeader(response: unknown, name: string, value: string): void;
  reply(response: unknown, body: unknown, status?: number): void;
}
export interface Fault {
  getStatus(): number;
}

// TODO: through the adapter only, set the header `x-by` to `neutral`, then reply with
// the failure's status and the body `{ error: { code: "HTTP_<status>" } }`. The
// response belongs to the platform (Express or Fastify): never read or call it yourself.
export function neutralCatch(adapter: Adapter, failure: Fault, response: unknown): void {
  void adapter;
  void failure;
  void response;
}
