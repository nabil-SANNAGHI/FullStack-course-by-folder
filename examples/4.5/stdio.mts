// file: examples/4.5/stdio.mts
// What are the three standard streams here? Depends on what the shell connected.
const streams = { stdin: process.stdin, stdout: process.stdout, stderr: process.stderr };
for (const [name, stream] of Object.entries(streams)) {
  console.log(`${name}: ${stream.constructor.name}, isTTY=${String(stream.isTTY)}`);
}
