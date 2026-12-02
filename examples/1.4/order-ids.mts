// file: examples/1.4/order-ids.mts
interface PartnerOrder {
  readonly id: number; // the partner's 64-bit id as a JSON number
  readonly idText: string; // the same id as a JSON string
}

const body = '{"id": 9007199254740993, "idText": "9007199254740993"}';
const order: PartnerOrder = JSON.parse(body); // JSON numbers become doubles
console.log(order.id, Number.isSafeInteger(order.id));

const id = BigInt(order.idText); // exact: parsed from the digits themselves
console.log(id, id === 9007199254740993n);

try {
  console.log(JSON.stringify({ id }));
} catch (error) {
  console.log(String(error));
}
console.log(JSON.stringify({ id: id.toString() })); // send it back as a string
