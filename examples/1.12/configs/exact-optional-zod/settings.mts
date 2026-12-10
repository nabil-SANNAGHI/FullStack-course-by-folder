// file: examples/1.12/configs/exact-optional-zod/settings.mts
import * as z from "zod";

const schema = z.object({ theme: z.string().optional() });
type Parsed = z.infer<typeof schema>;

interface Settings {
  theme?: string; // absent or a string, never undefined (Section 1.12.2)
}

function save(settings: Settings): void {
  console.log(JSON.stringify(settings));
}
const parsed: Parsed = schema.parse({});
save(parsed); // the error is here
