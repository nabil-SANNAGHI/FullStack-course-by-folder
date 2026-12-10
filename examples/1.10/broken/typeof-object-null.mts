function idOf(value: unknown): unknown {
  if (typeof value === "object") {
    return "id" in value ? value.id : undefined; // TS18047: value may be null
  }
  return undefined;
}
console.log(idOf({ id: 1 }));
