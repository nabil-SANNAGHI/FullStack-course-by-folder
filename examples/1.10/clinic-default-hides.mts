// The mistake: a default that returns text hides a state added later.
type Status = "draft" | "placed" | "shipped";

function label(status: Status): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "placed":
      return "Placed";
    default:
      return "unknown"; // "shipped" lands here and compiles without a warning
  }
}

for (const status of ["draft", "placed", "shipped"] as const) {
  console.log(status, "->", label(status));
}
