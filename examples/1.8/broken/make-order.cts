// file: examples/1.8/broken/make-order.cts
// module.exports is replaced by a function, so there is no named export to find.
module.exports = function makeOrder(id: string): { id: string } {
  return { id };
};
