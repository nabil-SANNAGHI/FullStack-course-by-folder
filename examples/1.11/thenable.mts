// file: examples/1.11/thenable.mts
// A thenable (Section 1.6.3): any object with a then method. PromiseLike<T> is the
// built-in type for one; typed generically, await gives back a T, not unknown.
function reveal(_value: unknown): void {}

interface Thenable<T> {
  then<U>(
    onFulfilled: (value: T) => U | PromiseLike<U>,
  ): PromiseLike<U>;
}

const ready: Thenable<number> = {
  then<U>(onFulfilled: (value: number) => U | PromiseLike<U>): PromiseLike<U> {
    return Promise.resolve(onFulfilled(42));
  },
};

const value = await ready;
reveal(value);
console.log(value + 1);
