// file: acme-orders/src/lib/paginate.mts
// Splits a sequence of orders into numbered pages of a fixed size, lazily. It works on
// Order only until Chapter 1.11 makes it work for any item type and drops this import.
import type { Order } from "../orders/order.mts";

export interface Page {
  readonly number: number; // 1 for the first page
  readonly items: readonly Order[];
}

function checkAtLeastOne(name: string, value: number): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${name} must be an integer of at least 1, got ${value}`);
  }
}

// Not a generator itself, so a bad page size throws at the call (Section 1.5.5).
export function paginate(
  source: Iterable<Order>,
  pageSize: number,
): Generator<Page, void, undefined> {
  checkAtLeastOne("pageSize", pageSize);
  return pagesOf(source, pageSize);
}

function* pagesOf(
  source: Iterable<Order>,
  pageSize: number,
): Generator<Page, void, undefined> {
  let items: Order[] = [];
  let number = 1;
  for (const order of source) {
    items.push(order);
    if (items.length === pageSize) {
      yield { number, items };
      number += 1;
      items = []; // a new array: the page just handed out keeps its items
    }
  }
  if (items.length > 0) yield { number, items }; // a shorter last page, never empty
}

// One page by number: skips the earlier pages lazily, then reads pageSize orders.
export function pageAt(source: Iterable<Order>, number: number, pageSize: number): Page {
  checkAtLeastOne("number", number);
  checkAtLeastOne("pageSize", pageSize);
  const items = Iterator.from(source)
    .drop((number - 1) * pageSize)
    .take(pageSize)
    .toArray();
  return { number, items };
}
