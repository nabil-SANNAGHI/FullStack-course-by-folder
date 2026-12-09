// file: examples/1.11/constraints.mts
function reveal(_value: unknown): void {}

// T extends { length: number }: every T must have a numeric length property.
function longest<T extends { length: number }>(left: T, right: T): T {
  return left.length >= right.length ? left : right;
}

// = string is the default type argument, used when the caller writes none.
interface Box<T = string> {
  value: T;
}

// The type parameter belongs to the class: each instance picks its own T.
class Stack<T = number> {
  #items: T[] = []; // a private field (Section 1.3.5)

  push(item: T): void {
    this.#items.push(item);
  }

  pop(): T | undefined {
    return this.#items.pop();
  }
}

const word = longest("ab", "c");
const list = longest([1], [2, 3]);
const plain: Box = { value: "mug" };
const counted: Box<number> = { value: 3 };
const numbers = new Stack();
const names = new Stack<string>();
numbers.push(7);
names.push("pen");

// A type test (Section 1.10.8): the next line must fail to compile, or tsc complains.
// @ts-expect-error a number has no length
longest(1, 2);

reveal(word);
reveal(list);
reveal(plain);
reveal(counted);
reveal(numbers);
reveal(names);
console.log(word, list, plain.value, counted.value, numbers.pop(), names.pop());
