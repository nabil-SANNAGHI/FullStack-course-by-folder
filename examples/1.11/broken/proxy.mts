// file: examples/1.11/broken/proxy.mts
export const bare = new Proxy(5, {});
export const explicit = new Proxy<string>("a", {});
