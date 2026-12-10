// file: examples/1.12/configs/exact-optional-zod/settings-fixed.mts
import * as z from "zod";

const schema = z.object({ theme: z.string().exactOptional() });

interface Settings {
  theme?: string;
}

function save(settings: Settings): void {
  console.log(JSON.stringify(settings));
}
save(schema.parse({}));
save(schema.parse({ theme: "dark" }));
