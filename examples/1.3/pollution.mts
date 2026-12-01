// file: examples/1.3/pollution.mts
// Record<string, unknown>: an object with any string keys whose values are not
// checked yet (Chapter 1.11).
function merge(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const key of Object.keys(source)) {
    const value = source[key];
    const existing = target[key]; // target["__proto__"] reads the prototype
    // typeof null is also "object", a historical quirk (Chapter 1.4)
    if (typeof existing === "object" && existing !== null) {
      Object.assign(existing, value); // copies value's own properties into existing
    } else {
      target[key] = value;
    }
  }
}

// JSON.parse turns JSON text into values; its result is any (Chapter 1.10).
const payload: Record<string, unknown> = JSON.parse('{"__proto__": {"isAdmin": true}}');
console.log(Object.keys(payload)); // in parsed JSON, an ordinary own key

const settings: Record<string, unknown> = {};
merge(settings, payload);
const fresh: Record<string, unknown> = {}; // an unrelated, brand-new object
console.log("isAdmin", fresh["isAdmin"]);
