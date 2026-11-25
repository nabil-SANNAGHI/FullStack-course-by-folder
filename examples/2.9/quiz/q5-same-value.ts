// file: examples/2.9/quiz/q5-same-value.ts
import { createExternalStore } from "../external-store.ts";

const store = createExternalStore({ count: 0 });
let calls = 0;
store.subscribe(() => {
  calls += 1;
});

store.setState(store.getState()); // (a) the same object
console.log(`a: calls ${calls}`);
store.setState({ ...store.getState() }); // (b) a copy with the same contents
console.log(`b: calls ${calls}`);
const state = store.getState();
state.count = 5; // (c) mutate, then hand back the same object
store.setState(state);
console.log(`c: calls ${calls}, count ${store.getState().count}`);
