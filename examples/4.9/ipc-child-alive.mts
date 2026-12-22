// file: examples/4.9/ipc-child-alive.mts
// Child: tells the parent it is ready; with the argument "listen" it also registers
// a 'message' listener. Without one, nothing keeps the process alive.
process.send?.({ ready: true });
if (process.argv[2] === "listen") process.on("message", () => undefined);
