// file: examples/3.8/proxy-app/app/api/health/route.ts
export function GET(): Response {
  return Response.json({ status: "ok" });
}
