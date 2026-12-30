// file: examples/5.6/exercises/ex-schema/check-schema.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-schema.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./schema.mts");
const { bootWith } = await load<Exercise>(import.meta.dirname, "schema.mjs");

async function refusal(lines: string[]): Promise<string> {
  try {
    await bootWith(lines);
    return "booted";
  } catch (error) {
    return (error as Error).message;
  }
}
const token = "t".repeat(16);
const start = JSON.stringify(process.env);

await test("a good file boots and PORT arrives as a number", async () =>
  (await bootWith(["PORT=3000", `API_TOKEN=${token}`])) === 3000);
await test("the limits of PORT (1 and 65535) boot, 0 and 65536 do not", async () =>
  (await bootWith(["PORT=1", `API_TOKEN=${token}`])) === 1
    && (await bootWith(["PORT=65535", `API_TOKEN=${token}`])) === 65535
    && (await refusal(["PORT=0", `API_TOKEN=${token}`])).includes("PORT")
    && (await refusal(["PORT=65536", `API_TOKEN=${token}`])).includes("PORT"));
await test("a PORT with a fraction fails (an integer is required)", async () =>
  (await refusal(["PORT=30.5", `API_TOKEN=${token}`])).includes("PORT"));
await test("a PORT that is not a number fails the boot and names PORT", async () => {
  const message = await refusal(["PORT=abc", `API_TOKEN=${token}`]);
  return message.startsWith("Config validation error") && message.includes("PORT")
    && !message.includes("API_TOKEN") && !message.includes("abc");
});
await test("a 15-character token fails, a 16-character token boots", async () =>
  (await refusal(["PORT=3000", `API_TOKEN=${"t".repeat(15)}`])).includes("API_TOKEN")
    && (await bootWith(["PORT=3000", `API_TOKEN=${token}`])) === 3000);
await test("a missing API_TOKEN fails and names only that key", async () => {
  const message = await refusal(["PORT=3000"]);
  return message.includes("API_TOKEN") && !message.includes("PORT");
});
await test("a missing key fails and the message holds no value", async () => {
  const message = await refusal([`API_TOKEN=${"s".repeat(15)}`]);
  return message.includes("PORT") && message.includes("API_TOKEN")
    && !message.includes("sss");
});
await test("process.env is back as it was after every boot", async () =>
  JSON.stringify(process.env) === start);
finish(
  "validationSchema alone validates, coerces PORT and names keys only",
  "ex-schema: replace validate by validationSchema: schema",
);
