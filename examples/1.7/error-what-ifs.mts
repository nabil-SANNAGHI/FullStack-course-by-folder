// file: examples/1.7/error-what-ifs.mts
import { runInNewContext } from "node:vm"; // runs code with its own built-ins

class NoName extends Error {} // no name field: inherits Error.prototype.name
console.log(String(new NoName("x")));

const plain = new Error("x");
const emptyCause = new Error("x", { cause: undefined });
console.log("cause" in plain, "cause" in emptyCause, emptyCause.cause);

const caused = new Error("save failed", { cause: new RangeError("bad price") });
console.log(Object.keys(caused), JSON.stringify(caused)); // cause is not enumerable

// Another realm: a separate set of built-ins with its own Error class
const foreign: unknown = runInNewContext('new Error("from another realm")');
console.log(Error.isError(foreign), foreign instanceof Error);
