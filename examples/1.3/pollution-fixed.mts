// file: examples/1.3/pollution-fixed.mts
const blocked = ["__proto__", "constructor", "prototype"];

function merge(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const key of Object.keys(source)) {
    // defense 1: never write these keys (continue skips to the next key)
    if (blocked.includes(key)) continue;
    const value = source[key];
    const existing = target[key];
    if (typeof existing === "object" && existing !== null) {
      Object.assign(existing, value);
    } else {
      target[key] = value;
    }
  }
}

const payload: Record<string, unknown> = JSON.parse('{"__proto__": {"isAdmin": true}}');
// defense 2: a target with no prototype has no __proto__ accessor to reach through
const settings: Record<string, unknown> = Object.create(null);
merge(settings, payload);
const fresh: Record<string, unknown> = {};
console.log("isAdmin", fresh["isAdmin"], Object.keys(settings));
