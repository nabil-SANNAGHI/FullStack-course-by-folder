// file: examples/3.8/proxy-app/variants/api/host/route.ts
export async function GET(request: Request): Promise<Response> {
  const { headers } = request;
  return Response.json({
    fromUrl: headers.get("x-from-url"),
    fromHost: headers.get("x-from-host"),
  });
}
