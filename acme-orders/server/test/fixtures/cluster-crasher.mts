// file: acme-orders/server/test/fixtures/cluster-crasher.mts
// A cluster worker that ends at once: `1` (default) crashes, `2` is EXIT_CONFIG, `idle`
// waits until its channel closes. The cap stops an orphan from living for ever.
import cluster from "node:cluster";

const mode = process.argv[2] ?? "1";
if (mode === "idle") {
  const cap = setTimeout(() => process.exit(3), 25_000);
  cluster.worker?.on("disconnect", () => clearTimeout(cap)); // then the loop is empty
} else {
  process.exit(Number(mode));
}
