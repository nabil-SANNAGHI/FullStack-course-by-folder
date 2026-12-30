// file: examples/5.7/broken/unknown-adapter.mts
// A host that names an adapter DataModule has no branch for fails at compile time.
import { DataModule } from "../data-module.mts";

export const wrong = DataModule.register({ adapter: "postgres" });
