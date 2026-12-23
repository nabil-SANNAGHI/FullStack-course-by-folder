// file: examples/4.9/ipc-echo.mts
// Child: reports the constructor name of each value that arrived, sends a Buffer back,
// then disconnects.
// process.send is optional in @types/node, so the guard narrows it before the call.
function reply(message: object): void {
  if (process.send === undefined) throw new Error("started without an IPC channel");
  process.send(message);
}

const kind = (value: unknown): string =>
  value === null || value === undefined ? String(value) : value.constructor.name;

process.on("message", (message: Record<string, unknown>) => {
  const kinds = Object.fromEntries(
    Object.entries(message).map(([key, value]) => [key, kind(value)]));
  reply({ kinds, isBuffer: Buffer.isBuffer(message["buf"]), back: Buffer.from("hi") });
  process.disconnect?.();
});
