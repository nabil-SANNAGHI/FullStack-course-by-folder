// file: examples/1.6/quiz/number-after-await.mts
// Backs the answer to quiz question 9 (Section 1.6.14); not shown in Section 1.6.12.
// Rows 1 and 2 are saved in parallel; row 1's save is slow (40 ms), row 2's fast (10 ms).
function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function numbers(): () => string {
  let next = 1001;
  return () => {
    const id = `A-${next}`; // like the lab's nextId: each call takes the next number
    next += 1;
    return id;
  };
}

const saveMs = new Map<string, number>([
  ["row 1", 40],
  ["row 2", 10],
]);

// The lab's order: number first, then await the save
async function numberThenSave(row: string, nextId: () => string): Promise<string> {
  const id = nextId();
  await wait(saveMs.get(row) ?? 0);
  return `${row} ${id}`;
}

// The other order: await the save, then take the number
async function saveThenNumber(row: string, nextId: () => string): Promise<string> {
  await wait(saveMs.get(row) ?? 0);
  const id = nextId();
  return `${row} ${id}`;
}

async function main(): Promise<void> {
  const before = numbers();
  const a = await Promise.all(["row 1", "row 2"].map((r) => numberThenSave(r, before)));
  console.log("number before await:", a.join(", "));
  const after = numbers();
  const b = await Promise.all(["row 1", "row 2"].map((r) => saveThenNumber(r, after)));
  console.log("number after await: ", b.join(", "));
}

main();
