// file: examples/1.3/missing-field.mts
interface OrderResponse {
  id: string;
  totalMinor?: number;
}

// Bug: meant to make totalMinor read-only, also made it non-enumerable.
function toResponse(id: string, totalMinor: number): OrderResponse {
  const body: OrderResponse = { id };
  Object.defineProperty(body, "totalMinor", { value: totalMinor, writable: false });
  return body;
}

const body = toResponse("A-1", 3000);
console.log("symptom:", JSON.stringify(body));
console.log("diagnosis:", Object.getOwnPropertyDescriptor(body, "totalMinor"));

function toResponseFixed(id: string, totalMinor: number): OrderResponse {
  const fixed: OrderResponse = { id };
  Object.defineProperty(fixed, "totalMinor", { value: totalMinor, enumerable: true });
  return fixed;
}
console.log("fixed:", JSON.stringify(toResponseFixed("A-1", 3000)));

// Second mistake: writing to a getter-only property through a parameter type
// without readonly.
function resetTotal(target: { totalMinor: number }): void {
  target.totalMinor = 0; // TypeScript allows it: the parameter type is not readonly
}
const line = {
  quantity: 2,
  get totalMinor() {
    return this.quantity * 1500;
  },
};
try {
  resetTotal(line);
} catch (error) {
  console.log(String(error));
}
