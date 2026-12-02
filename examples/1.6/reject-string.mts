// file: examples/1.6/reject-string.mts
async function load(): Promise<string> {
  throw "feed down"; // a string, not an Error: no stack, no message property
}

load();
