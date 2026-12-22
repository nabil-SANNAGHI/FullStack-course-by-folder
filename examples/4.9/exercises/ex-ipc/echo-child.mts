// file: examples/4.9/exercises/ex-ipc/echo-child.mts
// Given, not to edit: sends each message it receives straight back to its parent.
process.on("message", (message) => {
  process.send?.(message);
});
