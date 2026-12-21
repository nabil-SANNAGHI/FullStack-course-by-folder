// file: examples/4.5/stdin.mts
// Read all of standard input as chunks: node stdin.mts
let bytes = 0;
let chunks = 0;
console.log(`stdin isTTY=${String(process.stdin.isTTY)}`);
for await (const chunk of process.stdin) {
  bytes += (chunk as Buffer).length;
  chunks++;
}
console.log(`read ${bytes} bytes in ${chunks} chunks`);
