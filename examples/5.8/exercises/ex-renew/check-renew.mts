// file: examples/5.8/exercises/ex-renew/check-renew.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-renew. The clock is a number
// the check moves by hand (`now` is the lock's argument), so nothing waits.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./renewable-lock.mts");
const { createRenewableLock } =
  await load<Exercise>(import.meta.dirname, "renewable-lock.mjs");

function clocked() {
  const clock = { t: 0 };
  return { clock, lock: createRenewableLock(() => clock.t) };
}

await test("a renewal before the expiry moves the expiry", async () => {
  const { clock, lock } = clocked();
  const lease = await lock.acquire("job", 10);
  clock.t = 5;
  const renewed = await lease?.renew(10);
  clock.t = 14;
  const at14 = await lock.acquire("job", 10);
  clock.t = 15;
  const at15 = await lock.acquire("job", 10);
  return renewed === true && at14 === undefined && at15 !== undefined;
});

await test("a renewal counts from now, and from its own time to live", async () => {
  const { clock, lock } = clocked();
  const lease = await lock.acquire("job", 10);
  clock.t = 5;
  await lease?.renew(10); // expires at 15
  clock.t = 9;
  await lease?.renew(10); // expires at 19, not 25
  clock.t = 18;
  const at18 = await lock.acquire("job", 10);
  clock.t = 19;
  const at19 = await lock.acquire("job", 10);
  return at18 === undefined && at19 !== undefined;
});

await test("a long renewal is longer than the first time to live", async () => {
  const { clock, lock } = clocked();
  const lease = await lock.acquire("job", 10);
  clock.t = 1;
  await lease?.renew(100);
  clock.t = 50;
  return (await lock.acquire("job", 10)) === undefined;
});

await test("a lease whose time ran out cannot be renewed, even unclaimed", async () => {
  const { clock, lock } = clocked();
  const lease = await lock.acquire("job", 10);
  clock.t = 10; // the expiry itself: the name is free again
  const renewed = await lease?.renew(10);
  const other = await lock.acquire("job", 10);
  return renewed === false && other !== undefined;
});

await test("a lease taken over answers false and leaves the new holder alone",
  async () => {
    const { clock, lock } = clocked();
    const first = await lock.acquire("job", 10);
    clock.t = 11;
    await lock.acquire("job", 10); // the new holder, expires at 21
    clock.t = 12;
    const renewed = await first?.renew(100);
    clock.t = 22;
    const third = await lock.acquire("job", 10);
    return renewed === false && third !== undefined;
  });

await test("a released lease cannot be renewed", async () => {
  const { lock } = clocked();
  const lease = await lock.acquire("job", 10);
  await lease?.release();
  const renewed = await lease?.renew(10);
  const again = await lock.acquire("job", 10);
  return renewed === false && again !== undefined;
});

await test("a renewal keeps the lock held until release frees it", async () => {
  const { clock, lock } = clocked();
  const lease = await lock.acquire("job", 10);
  clock.t = 5;
  await lease?.renew(10);
  const held = await lock.acquire("job", 10);
  await lease?.release();
  const freed = await lock.acquire("job", 10);
  return held === undefined && freed !== undefined;
});

await test("a renewal may also shorten the time that is left", async () => {
  const { clock, lock } = clocked();
  const lease = await lock.acquire("job", 100);
  clock.t = 1;
  await lease?.renew(10); // expires at 11, not 100
  clock.t = 11;
  return (await lock.acquire("job", 10)) !== undefined;
});

await test("release by a lease that was taken over frees nothing", async () => {
  const { clock, lock } = clocked();
  const first = await lock.acquire("job", 10);
  clock.t = 11;
  await lock.acquire("job", 10); // the new holder, expires at 21
  await first?.release();
  clock.t = 12;
  return (await lock.acquire("job", 10)) === undefined;
});

await test("renewing one name does not renew another", async () => {
  const { clock, lock } = clocked();
  const mine = await lock.acquire("a", 10);
  await lock.acquire("b", 10);
  clock.t = 5;
  await mine?.renew(100);
  clock.t = 11;
  return (await lock.acquire("b", 10)) !== undefined
    && (await lock.acquire("a", 10)) === undefined;
});

finish("a lease is renewed only by its holder, before it expires",
  "ex-renew: write renew(ttlMs) on the lease");
