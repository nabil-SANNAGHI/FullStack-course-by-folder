function idOf(value: unknown): unknown {
  if (typeof value === "object") {
    return "id" in value ? value.id : undefined;
  }
  return undefined;
}
console.log(idOf({ id: 1 }));
