// file: examples/5.7/interleave-run.mts
// One connection, two requests. A real BEGIN held across an await lets request B's
// write run inside A's transaction, and A's rollback takes it away. The same two
// requests with one synchronous BEGIN ... COMMIT per unit cannot interleave.
import { DatabaseSync } from "node:sqlite";
import { setTimeout as sleep } from "node:timers/promises";

function fresh(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE o (ref TEXT PRIMARY KEY) STRICT");
  return db;
}
const refs = (db: DatabaseSync): string =>
  JSON.stringify(db.prepare("SELECT ref FROM o").all().map((r) => r["ref"]));

const held = fresh();
const putHeld = held.prepare("INSERT INTO o VALUES (?)");
await Promise.all([
  (async () => { // request A: BEGIN, a write, an await, then a failure
    held.exec("BEGIN");
    putHeld.run("a1");
    await sleep(20);
    held.exec("ROLLBACK");
  })(),
  (async () => { // request B: a single write, committed "at once"
    await sleep(5);
    putHeld.run("b1");
    console.log("held BEGIN: B reads its own write:", refs(held));
  })(),
]);
console.log("held BEGIN: rows after A rolled back:", refs(held));

const sync = fresh();
const putSync = sync.prepare("INSERT INTO o VALUES (?)");
const commit = (ref: string, fail: boolean): void => {
  sync.exec("BEGIN");
  try {
    putSync.run(ref);
    if (fail) throw new Error("handler failed");
    sync.exec("COMMIT");
  } catch (e) {
    sync.exec("ROLLBACK");
    throw e;
  }
};
await Promise.all([
  sleep(0).then(() => commit("a1", true)).catch(() => undefined),
  sleep(5).then(() => commit("b1", false)),
]);
console.log("one synchronous unit each: rows:", refs(sync));
