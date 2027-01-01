// file: examples/5.5/rxjs-minimum.mts
import {
  catchError, EMPTY, EmptyError, firstValueFrom, from, lastValueFrom, map, Observable,
  of, retry, tap, throwError, timeout, TimeoutError,
} from "rxjs";

let runs = 0;
const cold = new Observable<number>((subscriber) => {
  runs += 1;
  subscriber.next(runs);
  subscriber.complete();
});
const piped = of(1).pipe(tap(() => console.log("tap ran")), map((n) => n * 10));
console.log(`created and piped, not subscribed: runs=${runs}`);
const [a, b] = [await firstValueFrom(cold), await firstValueFrom(cold)];
console.log(`subscribed twice: ${a}, ${b}`);
console.log(`pipe subscribed: ${await lastValueFrom(piped)}`);
console.log(`of(1, 2, 3): first=${await firstValueFrom(of(1, 2, 3))}`
  + ` last=${await lastValueFrom(of(1, 2, 3))}`);
try {
  await firstValueFrom(EMPTY);
} catch (e) {
  console.log(`firstValueFrom(EMPTY) is EmptyError: ${e instanceof EmptyError}`);
}
const dflt = await firstValueFrom(EMPTY, { defaultValue: "none" });
console.log(`with defaultValue: ${dflt}`);
const failing = throwError(() => new Error("boom"));
try {
  await lastValueFrom(failing.pipe(
    catchError((e: Error) => throwError(() => new Error(`mapped: ${e.message}`)))));
} catch (e) {
  console.log(`catchError with throwError: ${(e as Error).message}`);
}
console.log(`catchError with of: ${await lastValueFrom(
  failing.pipe(catchError(() => of("fallback"))))}`);
let attempts = 0;
const flaky = new Observable<string>((s) => {
  attempts += 1;
  if (attempts < 3) s.error(new Error(`try ${attempts}`));
  else { s.next("ok"); s.complete(); }
});
const got = await lastValueFrom(flaky.pipe(retry(2)));
console.log(`retry(2): ${got} after ${attempts} attempts`);
let finishedLate = false;
const work = new Promise<string>((resolve) => setTimeout(() => {
  finishedLate = true;
  resolve("done");
}, 100));
try {
  await lastValueFrom(from(work).pipe(timeout(20)));
} catch (e) {
  console.log(`timeout(20): ${e instanceof TimeoutError ? "TimeoutError" : "other"},`
    + ` work finished yet: ${finishedLate}`);
}
await work;
console.log(`later: work finished: ${finishedLate}`);
