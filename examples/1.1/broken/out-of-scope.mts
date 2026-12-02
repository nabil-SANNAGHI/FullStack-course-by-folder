// file: examples/1.1/broken/out-of-scope.mts
function lineLabel(count: number): string {
  if (count > 1) {
    const suffix = "s"; // block scope: visible only inside these braces
    console.log("inside:", suffix);
  }
  return `${count} line${suffix}`; // no binding named suffix on the chain here
}

try {
  console.log(lineLabel(2));
} catch (error) {
  console.log(String(error));
}

try {
  undeclared = 1; // assigning a name that was never declared
} catch (error) {
  console.log(String(error));
}
