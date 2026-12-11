// file: examples/3.7/clinic/routes/counter-bump/route.ts
import { bump } from "@/src/counter";

export function POST(): Response {
  bump();
  return Response.json({ wrote: 1 });
}
