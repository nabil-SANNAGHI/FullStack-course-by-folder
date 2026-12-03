// file: examples/1.7/using-what-ifs.mts
function handle(name: string): Disposable {
  console.log(`open ${name}`);
  return { [Symbol.dispose]: () => console.log(`close ${name}`) };
}

// 1: return inside the block disposes before the caller gets the value.
function early(): string {
  using _e = handle("e");
  return "e";
}

// 2: null (or undefined) is allowed: there is nothing to dispose.
function maybe(found: boolean): string {
  using h = found ? handle("f") : null;
  return h === null ? "no handle, no error" : "had a handle";
}

// 3: a generator is disposable; disposing it runs its finally (Section 1.5.5).
function* pages(): Generator<number> {
  try {
    yield 1;
    yield 2;
  } finally {
    console.log("generator cleanup");
  }
}

// 4: await using also accepts a sync disposable.
async function syncInAsync(): Promise<void> {
  await using _g = handle("g");
  console.log("body g");
}

async function main(): Promise<void> {
  console.log(`returning ${early()}`);
  console.log(maybe(false));
  {
    using it = pages();
    console.log(`first page ${it.next().value}`);
  }
  await syncInAsync();
}

main();
