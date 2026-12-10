// file: examples/1.10/solutions/broken/lookup-union-arg.mts
import { lookup } from "../ex-overloads.mts";

function lookupAny(query: string | readonly string[]) {
  return lookup(query);
}

console.log(lookupAny("a"));
