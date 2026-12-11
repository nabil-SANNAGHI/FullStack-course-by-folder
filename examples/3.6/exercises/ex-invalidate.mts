// file: examples/3.6/exercises/ex-invalidate.mts
// Starter for the exercise "Independent: pick the invalidation call" (Section 3.6.13).
//
// Scenario. The price lives in a "use cache" read tagged "price" that two routes use,
// `/catalog` and `/product/mug-01`. The shopper's note is read straight from the store
// on the page, with no cache. Each action must leave the screen of the person who
// pressed the button correct, and every other reader of the price as well.
// Assume a fully dynamic route like the fixture of Section 3.6.8: that is the only
// place `refresh()` was verified; check it on your own route.
export interface Store {
  price: number;
  note: string;
}

// The framework calls, passed in so a test can record them. In the app you import
// them from "next/cache"; `refresh` is exported there too (Section 3.6.8).
export interface Invalidation {
  updateTag(tag: string): void;
  revalidatePath(path: string): void;
  refresh(): void;
}

// Bug: both actions call refresh().
export function createActions(store: Store, next: Invalidation) {
  return {
    async raisePriceAction(formData: FormData): Promise<void> {
      store.price += Number(formData.get("cents") ?? 0);
      next.refresh();
    },
    async saveNoteAction(formData: FormData): Promise<void> {
      store.note = String(formData.get("note") ?? "");
      next.refresh();
    },
  };
}
