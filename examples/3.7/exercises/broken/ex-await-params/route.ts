// file: examples/3.7/exercises/broken/ex-await-params/route.ts
// Starter for the exercise "Guided: await the params" (Section 3.7.13).
type Context = { params: Promise<{ id: string }> };

const ITEMS = ["mug", "pen"];

export async function GET(_request: Request, ctx: Context): Promise<Response> {
  const { id } = ctx.params;
  const name = ITEMS[Number(id)];
  if (name === undefined) {
    const error = { code: "not_found", message: "No item." };
    return Response.json({ error }, { status: 404 });
  }
  return Response.json({ id, name });
}
