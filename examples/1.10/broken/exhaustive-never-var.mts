type Shape = { kind: "circle"; r: number } | { kind: "square"; side: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.r ** 2;
    default: {
      const missing: never = shape; // square is not handled
      return missing;
    }
  }
}
console.log(area({ kind: "circle", r: 1 }));
