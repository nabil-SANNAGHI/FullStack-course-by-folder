// file: examples/3.7/get-caching/broken/boom/route.ts
export function GET(): Response {
  throw new Error("secret detail");
}
