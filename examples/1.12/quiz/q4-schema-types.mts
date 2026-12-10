// file: examples/1.12/quiz/q4-schema-types.mts
import * as z from "zod";

function revealType<T>(): void {} // read by the reveal tool

const item = z.object({
  note: z.string().optional(),
  quantity: z.number().default(1),
  sku: z.string().brand<"Sku">(),
});

revealType<z.input<typeof item>>();
revealType<z.infer<typeof item>>();
revealType<z.input<typeof item>["quantity"]>();
revealType<z.infer<typeof item>["sku"]>();
