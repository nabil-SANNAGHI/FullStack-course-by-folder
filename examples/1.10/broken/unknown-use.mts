// file: examples/1.10/broken/unknown-use.mts
function size(u: unknown): number {
  return u.length;
}
console.log(size("abc"));
