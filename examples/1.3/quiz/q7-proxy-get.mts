// file: examples/1.3/quiz/q7-proxy-get.mts
const settings: Record<string, string> = { currency: "EUR" };

const withDefaults = new Proxy(settings, {
  get(target, key, receiver) {
    if (typeof key === "string" && !(key in target)) return "unset";
    return Reflect.get(target, key, receiver);
  },
});

console.log(withDefaults.currency, withDefaults.locale);
console.log("locale" in withDefaults, "currency" in withDefaults);
console.log(Object.keys(withDefaults));
