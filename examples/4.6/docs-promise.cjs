// file: examples/4.6/docs-promise.cjs
// The async_hooks page's promise example, unchanged (CommonJS form).
const { executionAsyncId, triggerAsyncId } = require("node:async_hooks");

Promise.resolve(1729).then(() => {
  console.log(`eid ${executionAsyncId()} tid ${triggerAsyncId()}`);
});
// produces:
// eid 1 tid 0
