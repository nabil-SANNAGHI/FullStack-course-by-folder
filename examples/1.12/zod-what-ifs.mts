// file: examples/1.12/zod-what-ifs.mts
import { z } from "zod"; // the named form also exists; Part 02 uses it

function show(error: z.ZodError | undefined): void {
  for (const { code, path, message } of error?.issues ?? []) {
    console.log(`${code} at [${path.join(",")}]: ${message}`);
  }
}

const user = z.object({ name: z.string() });
const body: unknown = JSON.parse('{"name":"x","isAdmin":true}');
console.log(user.safeParse(body).data); // unknown key stripped
show(z.strictObject({ name: z.string() }).safeParse(body).error);

const qty = z.coerce.number(); // runs Number(input) first (Section 1.4.3)
console.log(qty.safeParse("").data);
show(qty.safeParse("abc").error);

const sku = z.string().brand<"Sku">();
type Sku = z.infer<typeof sku>;
const parsed: Sku = sku.parse("MUG-1");
console.log(parsed, typeof parsed);

const event = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("placed"), orderId: z.string() }),
  z.object({ kind: z.literal("cancelled"), reason: z.string() }),
]);
console.log(event.safeParse({ kind: "cancelled", reason: "late" }).success);
show(event.safeParse({ kind: "shipped" }).error);

try {
  user.parse(42);
} catch (error) {
  console.log(error instanceof z.ZodError, error instanceof Error);
}

// Mistake: parse returns a new object; the original keeps its extra key.
const original: Record<string, unknown> = JSON.parse('{"name":"x","isAdmin":true}');
const clean = user.parse(original);
console.log(clean === original, "isAdmin" in clean, "isAdmin" in original);
