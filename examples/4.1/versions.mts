// file: examples/4.1/versions.mts
const keys = ["node", "v8", "uv", "openssl", "modules", "napi"] as const;
for (const key of keys) {
  console.log(`${key} ${process.versions[key]}`);
}
console.log(`release ${process.release.name}, lts ${process.release.lts}`);
console.log(`keys ${Object.keys(process.versions).length}`);
