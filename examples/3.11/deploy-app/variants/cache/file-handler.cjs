// file: examples/3.11/deploy-app/variants/cache/file-handler.cjs
// A cache handler for the fixture only: one JSON file per key in CACHE_DIR, tag
// invalidation times in tags.json. No eviction, no locking: not for production.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const dir = process.env.CACHE_DIR ?? path.join(process.cwd(), ".cache-files");
fs.mkdirSync(dir, { recursive: true });
const tagsFile = path.join(dir, "tags.json");
const log = (...a) => console.log(`[handler ${process.pid}]`, ...a);
const file = (key) => path.join(dir, crypto.createHash("sha1").update(key).digest("hex"));
const readTags = () => {
  try { return JSON.parse(fs.readFileSync(tagsFile, "utf8")); } catch { return {}; }
};
const writeAtomic = (target, text) => {
  const tmp = `${target}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, target);
};

module.exports = {
  async get(cacheKey, softTags) {
    let entry;
    try {
      entry = JSON.parse(fs.readFileSync(file(cacheKey), "utf8"));
    } catch {
      log("get miss");
      return undefined;
    }
    const tags = readTags();
    for (const tag of [...entry.tags, ...softTags]) {
      if ((tags[tag] ?? 0) > entry.timestamp) {
        log("get miss (tag", tag, ")");
        return undefined;
      }
    }
    log("get hit");
    const bytes = Buffer.from(entry.value, "base64");
    const value = new ReadableStream({
      start(c) {
        c.enqueue(bytes);
        c.close();
      },
    });
    return { ...entry, value };
  },
  async set(cacheKey, pendingEntry) {
    const entry = await pendingEntry;
    const bytes = new Uint8Array(await new Response(entry.value).arrayBuffer());
    const value = Buffer.from(bytes).toString("base64");
    writeAtomic(file(cacheKey), JSON.stringify({ ...entry, value }));
    log("set", bytes.length, "bytes tags=" + entry.tags.join(","));
  },
  async refreshTags() {},
  async getExpiration(tags) {
    const all = readTags();
    return Math.max(...tags.map((t) => all[t] ?? 0), 0);
  },
  async updateTags(tags) {
    const all = readTags();
    for (const t of tags) all[t] = Date.now();
    writeAtomic(tagsFile, JSON.stringify(all));
    log("updateTags", tags.join(","));
  },
};
