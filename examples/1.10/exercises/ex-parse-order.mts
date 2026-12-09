// Starter for Exercise 1 (Section 1.10.11). parseOrder trusts JSON.parse, whose result
// has the type any (Section 1.10.6), so the compiler checks nothing it reads.
function parseOrder(text: string) {
  const data = JSON.parse(text);
  return { total: data.total / 100, lineCount: data.lines.length };
}

const inputs = ['{"total":1250,"lines":[1,2]}', "{}", '{"total":"twelve","lines":[]}'];
for (const text of inputs) {
  try {
    console.log(parseOrder(text));
  } catch (error) {
    console.log(error instanceof Error ? error.name : "not an Error", "for", text);
  }
}
