// file: examples/1.6/lost-rejection.mts
function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
function fetchId(): Promise<string> {
  return Promise.resolve("A-1");
}
function saveRow(id: string): Promise<void> {
  return wait(20).then(() => {
    throw new Error(`save failed for ${id}`);
  });
}

function importFixed(): Promise<void> {
  return fetchId()
    .then((id) => saveRow(id)) // returned: the chain waits for the save
    .then(() => console.log("import (fixed) finished"))
    .catch((reason: unknown) => console.log(`import (fixed) failed: ${String(reason)}`));
}

function importBroken(): Promise<void> {
  return fetchId()
    .then((id) => {
      saveRow(id).then(() => console.log(`saved ${id}`)); // nested and not returned
    })
    .then(() => console.log("import (broken) finished"))
    .catch((reason: unknown) => console.log(`import (broken) failed: ${String(reason)}`));
}

importFixed().then(importBroken); // fixed first, so its line prints before the crash
