// file: examples/1.6/unhandled.mts
async function load(): Promise<string> {
  throw new Error("feed down"); // inside an async function: rejects load()'s promise
}

load(); // no await, no catch: nobody handles the rejection
console.log("after call");
