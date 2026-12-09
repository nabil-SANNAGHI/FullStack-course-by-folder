type Status = "draft" | "placed" | "shipped";

function label(status: Status): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "placed":
      return "Placed";
  }
}
console.log(label("draft"));
