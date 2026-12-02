// file: examples/1.6/quiz/q7-async-generator.mts
async function* pages(): AsyncGenerator<string, void, undefined> {
  for (let page = 1; page <= 3; page += 1) {
    console.log(`fetch page ${page}`);
    await null; // stands in for the network
    yield `rows of page ${page}`;
  }
  console.log("no more pages");
}

async function main(): Promise<void> {
  const feed = pages();
  for await (const rows of feed) {
    console.log(rows);
    if (rows.endsWith("2")) break;
  }
  console.log(await feed.next()); // one more pull after the loop
}

main();
