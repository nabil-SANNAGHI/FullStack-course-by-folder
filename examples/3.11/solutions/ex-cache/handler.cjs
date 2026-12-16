// file: examples/3.11/solutions/ex-cache/handler.cjs
// One Map per process: the same behaviour as the default handler, without eviction
// and without tags (this fixture never revalidates).
const entries = new Map();

module.exports = {
  async get(cacheKey) {
    const stored = entries.get(cacheKey);
    if (stored === undefined) return undefined;
    const value = new ReadableStream({
      start(controller) {
        controller.enqueue(stored.bytes);
        controller.close();
      },
    });
    return { ...stored.entry, value };
  },
  async set(cacheKey, pendingEntry) {
    const entry = await pendingEntry;
    const bytes = new Uint8Array(await new Response(entry.value).arrayBuffer());
    entries.set(cacheKey, { entry, bytes });
  },
  async refreshTags() {},
  async getExpiration() {
    return 0;
  },
  async updateTags() {},
};
