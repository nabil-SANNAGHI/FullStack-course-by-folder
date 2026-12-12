// file: examples/3.8/proxy-app/variants/api/tenant/route.ts
export async function GET(request: Request): Promise<Response> {
  return Response.json({ tenant: request.headers.get("x-tenant-id") });
}
