// file: examples/4.9/broken/ipc-send.mts
// Does not compile: `process.send` is optional, because a process started without an
// IPC channel has none.
process.send({ ready: true });
