// file: acme-orders/server/test/fixtures/crash-after-temp.mts
// Writes a file atomically and dies by SIGKILL between the flush and the rename: no
// handler, no finally, no cleanup runs. Usage: node crash-after-temp.mts <target>
import { writeFileAtomic } from "../../src/store/atomic-write.mts";

const target = process.argv[2];
if (target === undefined) throw new Error("usage: crash-after-temp.mts <target>");

await writeFileAtomic(target, "new content", {
  beforeRename: () => {
    process.kill(process.pid, "SIGKILL");
  },
});
console.log("unreachable: the rename ran");
