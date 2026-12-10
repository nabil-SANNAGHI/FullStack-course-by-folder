// file: examples/1.10/broken/widening-object.mts
type Status = "draft" | "placed" | "shipped";

function setStatus(id: string, status: Status): string {
  return `${id} is now ${status}`;
}

const draft = { status: "draft" }; // status is inferred as string
console.log(setStatus("A-1", draft.status)); // TS2345: an argument of a wrong type
