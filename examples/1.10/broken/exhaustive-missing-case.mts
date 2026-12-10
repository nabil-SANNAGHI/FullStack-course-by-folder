type Status = "draft" | "placed" | "shipped";

function assertNever(value: never): never {
  throw new Error(`unhandled: ${String(value)}`);
}

function label(status: Status): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "placed":
      return "Placed";
    default:
      return assertNever(status); // shipped was added to Status and not handled
  }
}
console.log(label("draft"));
