// file: examples/1.11/quiz/q6-typo-at-runtime.mts
type Status = "draft" | "placed" | "shipped";
type EventName = `order.${Status}`;

function announce(name: EventName): string {
  return `announced ${name}`;
}

// JSON.parse returns any (Section 1.10.6), so the compiler cannot check this name.
const incoming = JSON.parse('"order.shiped"');
console.log(announce(incoming));
