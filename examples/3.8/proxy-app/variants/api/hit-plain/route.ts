// file: examples/3.8/proxy-app/variants/api/hit-plain/route.ts
let count = 0;

export function GET(): Response {
  count += 1;
  return Response.json({ count });
}
