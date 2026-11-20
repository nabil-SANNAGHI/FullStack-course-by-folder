// file: examples/2.4/use-debounced-value.ts
import { useEffect, useState } from "react";

// Returns `value`, but only after it has stopped changing for `ms` milliseconds.
export function useDebouncedValue<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id); // a newer value cancels the pending one
  }, [value, ms]);
  return debounced;
}
