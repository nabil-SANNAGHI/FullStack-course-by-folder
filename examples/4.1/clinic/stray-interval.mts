// file: examples/4.1/clinic/stray-interval.mts
// usage: node stray-interval.mts <broken|fixed>
const fixed = process.argv[2] === "fixed";

function startJob(): () => void {
  const timer = setInterval(() => { /* poll for new orders */ }, 1000);
  return () => clearInterval(timer);
}

const stop = startJob();
console.log("job started, main module done");
if (fixed) stop();

// A late check; unref() so the check itself does not keep the process alive.
setTimeout(() => {
  const streams = new Set(["TTYWrap", "PipeWrap"]); // stdout and stderr, not the job
  const active = process.getActiveResourcesInfo()
    .filter((type) => !streams.has(type));
  console.log("still active:", active);
}, 300).unref();
process.on("beforeExit", () => console.log("beforeExit: loop is empty, exiting"));
