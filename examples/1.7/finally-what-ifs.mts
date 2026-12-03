// file: examples/1.7/finally-what-ifs.mts
function returnInFinally(): string {
  try {
    return "from try";
  } finally {
    return "from finally"; // replaces the try block's value; tsc allows it
  }
}

function throwInFinally(): void {
  try {
    throw new Error("save failed");
  } finally {
    throw new Error("cleanup failed"); // replaces "save failed", which is lost
  }
}

function* lines(): Generator<number> {
  try {
    yield 1;
    yield 2;
  } finally {
    console.log("sync generator cleanup"); // runs when the loop stops early
  }
}

async function* pages(): AsyncGenerator<number> {
  try {
    yield 1;
    yield 2;
  } finally {
    console.log("async generator cleanup");
  }
}

async function main(): Promise<void> {
  console.log(returnInFinally());
  try {
    throwInFinally();
  } catch (error: unknown) {
    console.log(String(error));
  }

  for (const line of lines()) {
    console.log(`got ${line}`);
    break; // calls the generator's return(), which runs its finally (Section 1.5.4)
  }
  for await (const page of pages()) {
    console.log(`got async ${page}`);
    break;
  }

  // the callback's return value (99) is ignored; the original value passes through
  const value = await Promise.resolve(1).finally(() => 99);
  console.log(`finally keeps value ${value}`);
}

main();
