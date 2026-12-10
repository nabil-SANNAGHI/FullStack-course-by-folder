// file: examples/1.12/broken/exact-optional/exact.mts
// Section 1.12.2: theme? means "absent, or one of these two", not "may hold undefined".
type Settings = { theme?: "dark" | "light" };

const absent: Settings = {};
const chosen: Settings = { theme: "dark" };
const explicit: Settings = { theme: undefined };

const settings: Settings = {};
settings.theme = undefined;

console.log(absent, chosen, explicit, settings);
