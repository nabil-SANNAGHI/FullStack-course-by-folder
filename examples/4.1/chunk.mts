// file: examples/4.1/chunk.mts (a self-queuing immediate lets a timer run)
const start = Date.now();
let slices = 0;
let timerRan = false;

setTimeout(() => {
  timerRan = true;
  console.log("timer ran while slices were still queued:", Date.now() - start < 100);
}, 10);

function slice(): void {
  slices += 1;
  if (Date.now() - start < 100) setImmediate(slice);
  else console.log("done; timer ran:", timerRan, "; many slices:", slices > 100);
}
slice();
