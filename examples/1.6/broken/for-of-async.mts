// file: examples/1.6/broken/for-of-async.mts
async function* ids(): AsyncGenerator<string, void, undefined> {
  yield "A-1";
}

for (const id of ids()) console.log(id); // a plain for...of: not an iterable
