import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(request: Request): Promise<Response> {
  const name = new URL(request.url).searchParams.get("name") ?? "terms";
  const text = await readFile(path.join(process.cwd(), "data", `${name}.txt`), "utf8");
  return new Response(text);
}
