// file: examples/1.7/abort-basics.mts
// EventTarget: an object that calls its listeners when an event is dispatched.
const target = new EventTarget();
const group = new AbortController(); // its signal removes listeners in one call
target.addEventListener("ping", () => console.log("ping 1"), { signal: group.signal });
target.addEventListener("ping", () => console.log("ping 2"), { signal: group.signal });
target.addEventListener("ping", () => console.log("once"), { once: true });
target.dispatchEvent(new Event("ping")); // calls the three listeners in order
group.abort(); // removes ping 1 and ping 2; "once" removed itself after one call
target.dispatchEvent(new Event("ping")); // no listener left: prints nothing
console.log("second dispatch done");

// The controller can abort; its signal is what you hand to others.
const controller = new AbortController();
const signal = controller.signal;
console.log("before:", signal.aborted, signal.reason);
signal.addEventListener("abort", () => console.log("abort event:", signal.aborted));
controller.abort();
controller.abort(); // ignored: a signal aborts once
console.log("reason:", String(signal.reason), signal.reason instanceof DOMException);

const user = new AbortController();
user.abort(new Error("user cancelled")); // any value can be the reason
try {
  user.signal.throwIfAborted(); // throws the reason if aborted
} catch (error: unknown) {
  console.log("throwIfAborted:", String(error));
}
console.log("AbortSignal.abort():", String(AbortSignal.abort().reason));
