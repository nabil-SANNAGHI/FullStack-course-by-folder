// file: examples/1.10/widening-fixed.mts
type Status = "draft" | "placed" | "shipped";

function setStatus(id: string, status: Status): string {
  return `${id} is now ${status}`;
}
function place(order: { id: string; status: Status }): string {
  return setStatus(order.id, order.status);
}
function reveal(_value: unknown): void {}

const byAnnotation: { status: Status } = { status: "draft" }; // 1: annotate
const byAsConst = { status: "draft" } as const; // 2: freeze the literal
const plain = { status: "draft" }; // widened to string, as in the broken example
reveal(byAnnotation.status);
reveal(byAsConst.status);
reveal(plain.status);

console.log(setStatus("A-1", byAnnotation.status));
console.log(setStatus("A-2", byAsConst.status));
// 3: build the value where the parameter type is expected, so "draft" stays a literal
console.log(place({ id: "A-3", status: "draft" }));
