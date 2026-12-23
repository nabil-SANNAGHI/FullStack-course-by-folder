// file: examples/4.6/docs-promise.mts
// The async_hooks page's promise example, unchanged (ES module form).
import { executionAsyncId, triggerAsyncId } from "node:async_hooks";

Promise.resolve(1729).then(() => {
  console.log(`eid ${executionAsyncId()} tid ${triggerAsyncId()}`);
});
// produces:
// eid 1 tid 0
