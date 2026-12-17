// file: examples/3.11/exercises/ex-cache/handler.cjs
// Starter: a handler that never finds anything. Before you run it, write down the
// three stamps a client gets from three requests to /api/stamp (Section 3.11.8).
// Then replace it with a handler that keeps entries in memory.
module.exports = {
  async get() {
    return undefined;
  },
  async set(_cacheKey, pendingEntry) {
    const entry = await pendingEntry;
    await new Response(entry.value).arrayBuffer(); // drain the stream, keep nothing
  },
  async refreshTags() {},
  async getExpiration() {
    return 0;
  },
  async updateTags() {},
};
