// file: examples/1.1/solutions/ex-id-generator.mts
export interface IdGenerator {
  readonly next: () => string;
  readonly reset: () => void;
}

export function createIdGenerator(prefix: string): IdGenerator {
  let count = 0; // one binding per call: every generator has its own count
  return {
    next: () => {
      count += 1;
      return `${prefix}-${count}`;
    },
    reset: () => {
      count = 0;
    },
  };
}
