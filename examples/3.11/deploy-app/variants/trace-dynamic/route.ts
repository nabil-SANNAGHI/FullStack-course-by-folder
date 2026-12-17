import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(): Promise<Response> {
  const parts = (process.env.TERMS_PARTS ?? "data/terms.txt").split("/");
  const text = await readFile(path.join(process.cwd(), ...parts), "utf8");
  return new Response(text);
}
