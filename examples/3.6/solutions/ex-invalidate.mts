// file: examples/3.6/solutions/ex-invalidate.mts
export interface Store {
  price: number;
  note: string;
}

export interface Invalidation {
  updateTag(tag: string): void;
  revalidatePath(path: string): void;
  refresh(): void;
}

export function createActions(store: Store, next: Invalidation) {
  return {
    async raisePriceAction(formData: FormData): Promise<void> {
      store.price += Number(formData.get("cents") ?? 0);
      // The price is cached and tagged, and two routes read it: updateTag expires the
      // tag for every reader and shows the writer the new value (Section 3.6.8).
      next.updateTag("price");
    },
    async saveNoteAction(formData: FormData): Promise<void> {
      store.note = String(formData.get("note") ?? "");
      // Nothing cached holds the note, so only this screen is stale: refresh() it. That
      // was verified on the fully dynamic fixture of Section 3.6.8, not on every route.
      next.refresh();
    },
  };
}
