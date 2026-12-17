// file: examples/3.10/variants/beacon/route.ts
type Beacon = { name: string; value: number; path: string };

// Unauthenticated and unvalidated: a teaching stub (validation is Chapter 9.7's).
export async function POST(request: Request): Promise<Response> {
  const type = request.headers.get("content-type");
  const m = JSON.parse(await request.text()) as Beacon;
  console.info(`vitals ${type} ${m.name} ${Number(m.value.toFixed(4))} ${m.path}`);
  return new Response(null, { status: 204 });
}
