// file: examples/3.7/bff/routes/bump/route.ts
import { addLine } from "@/src/store";

export function POST(): Response {
  addLine("acme", "ana", 1);
  addLine("acme", "ana", 1);
  return Response.json({ wrote: 2 });
}
