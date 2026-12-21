// file: examples/4.5/races.mts
// Three races on one file. Modes: lost-update, append, access-race.
import { access, appendFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const mode = process.argv[2] ?? "lost-update";
const dir = await mkdtemp(path.join(os.tmpdir(), "races-"));

async function bump(file: string): Promise<void> {
  const n = Number(await readFile(file, "utf8"));
  await writeFile(file, String(n + 1));
}

try {
  if (mode === "lost-update") {
    const file = path.join(dir, "counter.txt");
    await writeFile(file, "0");
    await Promise.all(Array.from({ length: 100 }, () => bump(file)));
    console.log("100 concurrent:", await readFile(file, "utf8"));
    await writeFile(file, "0");
    for (let i = 0; i < 100; i++) await bump(file);
    console.log("100 chained:", await readFile(file, "utf8"));
  } else if (mode === "append") {
    const file = path.join(dir, "log.ndjson");
    const line = (i: number) =>
      JSON.stringify({ i, pad: "x".repeat(200 - String(i).length - 15) }) + "\n";
    await Promise.all(Array.from({ length: 1000 }, (_, i) => appendFile(file, line(i))));
    const rows = (await readFile(file, "utf8")).split("\n").filter(Boolean);
    const ids: number[] = [];
    let bad = 0;
    for (const row of rows) {
      try { ids.push((JSON.parse(row) as { i: number }).i); } catch { bad++; }
    }
    console.log("line length:", line(0).length - 1, "lines:", rows.length);
    console.log("unparsable:", bad, "in submission order:", ids.every((v, k) => v === k));
  } else {
    const file = path.join(dir, "settings.json");
    const missing = await access(file).then(() => false, () => true);
    console.log("access says missing:", missing);
    await writeFile(file, "{}"); // another writer wins the race
    const failure = (error: unknown) => (error as NodeJS.ErrnoException).code;
    console.log("wx create:", await writeFile(file, "{}", { flag: "wx" }).catch(failure));
  }
} finally {
  await rm(dir, { recursive: true, force: true });
}
