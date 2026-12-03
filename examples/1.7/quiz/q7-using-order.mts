// file: examples/1.7/quiz/q7-using-order.mts
interface Resource extends Disposable {
  readonly name: string;
}

function acquire(name: string): Resource {
  console.log(`acquire ${name}`);
  return {
    name,
    [Symbol.dispose](): void {
      console.log(`dispose ${name}`);
    },
  };
}

function work(): void {
  using a = acquire("a");
  using stack = new DisposableStack();
  stack.defer(() => console.log("deferred cleanup"));
  using b = acquire("b");
  console.log(`working with ${a.name} and ${b.name}`);
  throw new Error("work failed");
}

try {
  work();
} catch (error: unknown) {
  console.log(`caught ${String(error)}`);
}
