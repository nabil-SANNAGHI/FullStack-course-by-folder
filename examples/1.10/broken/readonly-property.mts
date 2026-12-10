// file: examples/1.10/broken/readonly-property.mts
interface OrderRow {
  readonly id: string;
  note?: string;
}
const row: OrderRow = { id: "A-1" };
row.id = "A-2"; // readonly: no assignment through this name
console.log(row, row.note);
