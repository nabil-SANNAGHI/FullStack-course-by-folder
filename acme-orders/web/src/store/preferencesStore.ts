// file: acme-orders/web/src/store/preferencesStore.ts
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { safeLocalStorage } from "./storage.ts";

type ViewOptions = { compactLines: boolean; showTaxBreakdown: boolean };
export type Preferences = ViewOptions & {
  toggleCompactLines: () => void;
  toggleTaxBreakdown: () => void;
};

const isViewOptions = (value: unknown): value is ViewOptions =>
  typeof value === "object" &&
  value !== null &&
  "compactLines" in value &&
  typeof value.compactLines === "boolean" &&
  "showTaxBreakdown" in value &&
  typeof value.showTaxBreakdown === "boolean";

// One global store: how this device shows the cart, the same for every tenant.
// Nothing in it is private, so it needs no scope.
export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      compactLines: false,
      showTaxBreakdown: false,
      toggleCompactLines: () => set((s) => ({ compactLines: !s.compactLines })),
      toggleTaxBreakdown: () => set((s) => ({ showTaxBreakdown: !s.showTaxBreakdown })),
    }),
    {
      name: "acme-orders:preferences:v1",
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: ({ compactLines, showTaxBreakdown }): ViewOptions => ({
        compactLines,
        showTaxBreakdown,
      }),
      merge: (persisted, current) =>
        isViewOptions(persisted)
          ? {
              ...current,
              compactLines: persisted.compactLines,
              showTaxBreakdown: persisted.showTaxBreakdown,
            }
          : current,
    },
  ),
);
