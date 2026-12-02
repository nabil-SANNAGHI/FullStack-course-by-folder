// file: examples/1.6/blocking-loop.mts
// The zero-delay timer stands in for a health-check request that arrives now.
setTimeout(() => console.log("health check answered"), 0);

// A synchronous loop stands in for rendering a report over many orders.
let checksum = 0;
for (let step = 0; step < 50_000_000; step += 1) {
  checksum = (checksum + step) % 1_000_003; // busy work; no await, no timer
}
console.log("report rendered", checksum > 0);
