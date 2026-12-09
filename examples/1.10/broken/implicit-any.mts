// file: examples/1.10/broken/implicit-any.mts
function count(items) { // TS7006: a parameter without a type is implicitly any
  return items.length;
}
console.log(count(["a", "b"]));
