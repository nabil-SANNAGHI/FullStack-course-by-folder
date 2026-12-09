// file: acme-orders/src/lib/paginate.mts
// Splits a sequence of items into numbered pages of a fixed size, lazily. Generic since
// Section 1.11.9: T is the item type, so it serves orders, ids or anything iterable.

export interface Page<T> {
  readonly number: number; // 1 for the first page
  readonly items: readonly T[];
}

function checkAtLeastOne(name: string, value: number): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${name} must be an integer of at least 1, got ${value}`);
  }
}

// Not a generator itself, so a bad page size throws at the call (Section 1.5.5).
export function paginate<T>(
  source: Iterable<T>,
  pageSize: number,
): Generator<Page<T>, void, undefined> {
  checkAtLeastOne("pageSize", pageSize);
  return pagesOf(source, pageSize);
}

function* pagesOf<T>(
  source: Iterable<T>,
  pageSize: number,
): Generator<Page<T>, void, undefined> {
  let items: T[] = [];
  let number = 1;
  for (const item of source) {
    items.push(item);
    if (items.length === pageSize) {
      yield { number, items };
      number += 1;
      items = []; // a new array: the page just handed out keeps its items
    }
  }
  if (items.length > 0) yield { number, items }; // a shorter last page, never empty
}

// One page by number: skips the earlier pages lazily, then reads pageSize items.
export function pageAt<T>(
  source: Iterable<T>,
  number: number,
  pageSize: number,
): Page<T> {
  checkAtLeastOne("number", number);
  checkAtLeastOne("pageSize", pageSize);
  const items = Iterator.from(source)
    .drop((number - 1) * pageSize)
    .take(pageSize)
    .toArray();
  return { number, items };
}
