// file: examples/1.1/broken/const-reassign.mts
const limit = 50;
try {
  limit = 100; // reassigning a const binding
} catch (error) {
  console.log(String(error));
}
console.log("limit:", limit);
