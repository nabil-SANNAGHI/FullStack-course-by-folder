// file: examples/1.7/using-basics.mts
// A fake resource that logs when it opens and when it is released.
class Handle {
  readonly name: string;

  constructor(name: string) {
    this.name = name;
    console.log(`open ${name}`);
  }

  // The method `using` calls at the end of the block (well-known symbol, Section 1.4.2).
  [Symbol.dispose](): void {
    console.log(`close ${this.name}`);
  }
}

function inOrder(): void {
  using a = new Handle("a");
  using b = new Handle("b");
  console.log(`work with ${a.name} ${b.name}`);
} // block ends: b is disposed, then a (reverse order)

function bodyThrows(): void {
  // _: held only for its disposal, never read (noUnusedLocals skips such names)
  using _c = new Handle("c");
  throw new Error("body failed");
}

function bothThrow(): void {
  using _d = {
    [Symbol.dispose](): void {
      throw new Error("close d failed");
    },
  };
  throw new Error("body failed");
}

// DisposableStack: collect resources; on success, hand them all to the caller.
function openPair(): DisposableStack {
  using stack = new DisposableStack(); // disposed if a line below throws
  stack.use(new Handle("e")); // use(): dispose e with the stack
  stack.defer(() => console.log("deferred cleanup")); // defer(): run fn with it
  const moved = stack.move(); // move(): a new stack takes everything over
  console.log(`stack disposed after move: ${stack.disposed}`);
  return moved; // `using stack` finds the stack already disposed: nothing happens
}

inOrder();
try {
  bodyThrows();
} catch (error: unknown) {
  console.log(`caught ${String(error)}`);
}
try {
  bothThrow();
} catch (error: unknown) {
  if (error instanceof SuppressedError) {
    console.log(String(error));
    // error: the disposal's error; suppressed: the body's error
    const { error: thrown, suppressed } = error;
    console.log(`error: ${String(thrown)} | suppressed: ${String(suppressed)}`);
  }
}
{
  using pair = openPair();
  console.log(`work with a pair, disposed: ${pair.disposed}`);
} // the pair is disposed here: last added, first run
