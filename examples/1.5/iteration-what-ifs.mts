// file: examples/1.5/iteration-what-ifs.mts
const numbers = [1, 2, 3];
const once = numbers.values(); // an iterator over the array's items
console.log(once); // console.log shows only the iterator's kind, not its items
console.log(once[Symbol.iterator]() === once); // a built-in iterator returns itself
console.log([...once], [...once]); // spreading consumes it: the second pass is empty
console.log([...numbers], [...numbers]); // the array makes a new iterator each time

const countdown: Iterable<number> = {
  [Symbol.iterator](): Iterator<number> {
    let n = 3;
    return {
      next(): IteratorResult<number> {
        if (n === 0) return { value: undefined, done: true };
        n -= 1;
        return { value: n + 1, done: false };
      },
      return(): IteratorResult<number> {
        console.log("return called"); // the consumer stopped early
        return { value: undefined, done: true };
      },
    };
  },
};
for (const n of countdown) {
  console.log(n);
  if (n === 2) break;
}

const [a, ...others] = new Set(["a", "b", "c"]); // destructuring is a consumer too
console.log(a, others);
