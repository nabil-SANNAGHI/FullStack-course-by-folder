// file: examples/1.1/clinic-switch-tdz.mts
// Status labels. The broken version declares `let` inside one case of a switch.
type Status = "draft" | "placed";

function brokenLabel(status: Status): string {
  switch (status) {
    case "draft":
      let text = "Draft"; // the binding belongs to the whole switch block
      return text;
    case "placed":
      text = "Placed"; // same binding; its declaration never ran on this path
      return text;
  }
}

function fixedLabel(status: Status): string {
  switch (status) {
    case "draft": {
      const text = "Draft"; // braces: one block, one binding per case
      return text;
    }
    case "placed": {
      const text = "Placed";
      return text;
    }
  }
}

for (const label of [brokenLabel, fixedLabel]) { // label.name: the function's name
  for (const status of ["draft", "placed"] as const) {
    try {
      console.log(label.name, status, "->", label(status));
    } catch (error) {
      console.log(label.name, status, "->", String(error));
    }
  }
}
