// file: examples/1.4/typeof-null.mts
interface Line {
  readonly id: string;
}

// JSON.parse returns any (Section 1.3.3): tsc accepts this type without checking it
const lines: Line[] = JSON.parse('[{"id": "L-1"}, null]');

function idsBroken(items: Line[]): string[] {
  // bug: meant as "is a real object", but typeof null is "object" too
  return items.filter((item) => typeof item === "object").map((item) => item.id);
}

function idsFixed(items: Line[]): string[] {
  return items
    .filter((item) => item !== null && typeof item === "object")
    .map((item) => item.id);
}

try {
  console.log(idsBroken(lines));
} catch (error) {
  console.log(String(error));
}
console.log(idsFixed(lines));
