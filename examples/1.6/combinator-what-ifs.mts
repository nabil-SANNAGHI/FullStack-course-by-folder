// file: examples/1.6/combinator-what-ifs.mts
import { mock } from "node:test"; // mock timers work in a plain script too

function after(ms: number, label: string): Promise<string> {
  return new Promise<string>((resolve) => setTimeout(() => resolve(label), ms));
}

function parseQty(text: string): number {
  const qty = Number(text);
  if (!Number.isInteger(qty)) throw new RangeError(`not a quantity: ${text}`);
  return qty;
}

async function main(): Promise<void> {
  // What if the timers are mocked (Section 1.2.7)? No real waiting at all.
  mock.timers.enable({ apis: ["setTimeout"] });
  const raced = Promise.race([after(60, "slow"), after(10, "fast")]);
  const both = Promise.all([after(30, "A"), after(5, "B")]);
  mock.timers.runAll(); // fires every timer now, in time order
  console.log("after runAll (sync)");
  console.log("race:", await raced);
  console.log("all:", await both);
  mock.timers.reset();

  // What if the input is empty?
  const nobody = Promise.race([]); // no input can ever settle it
  console.log("all of []:", await Promise.all([]));
  console.log("allSettled of []:", await Promise.allSettled([]));
  const none = Promise.any([]); // rejects: there is nothing to fulfill with
  await none.catch((reason: unknown) => console.log("any of []:", String(reason)));

  // What if the function throws synchronously?
  const viaTry = Promise.try(parseQty, "two"); // the throw becomes a rejection
  await viaTry.catch((reason: unknown) => console.log("Promise.try:", String(reason)));
  try {
    Promise.resolve(parseQty("two")); // parseQty throws before a promise exists
  } catch (error: unknown) {
    console.log("direct call threw:", String(error));
  }
  console.log("race of [] at the end:", nobody);
}

main();
