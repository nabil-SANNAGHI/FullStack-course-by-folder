// file: examples/1.12/broken/enum.mts
// Section 1.12.4: an enum needs generated code, so it is not erasable syntax.
enum Status {
  Open,
  Shipped,
}

console.log(Status.Shipped);
