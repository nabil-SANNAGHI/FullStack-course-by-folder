// file: examples/3.11/clinic/computed-route.ts
// Broken: the file name is computed at run time, so the build cannot know which file
// the route needs and traces the whole project (Section 3.11.2).
import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(): Promise<Response> {
  const parts = (process.env.TERMS_PARTS ?? "data/terms.txt").split("/");
  const text = await readFile(path.join(process.cwd(), ...parts), "utf8");
  return new Response(text);
}
