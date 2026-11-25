// file: examples/2.9/persist-preferences.ts
import { cleanup } from "./dom.ts"; // for localStorage
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type Preferences = { compactLines: boolean; toggleCompactLines: () => void };

// A factory only so this demo can build a second store, as a reload would.
function createPreferences() {
  return create<Preferences>()(
    persist(
      (set) => ({
        compactLines: false,
        toggleCompactLines: () => set((s) => ({ compactLines: !s.compactLines })),
      }),
      {
        name: "acme:preferences", // the localStorage key
        storage: createJSONStorage(() => localStorage), // the default, written out
        partialize: (s) => ({ compactLines: s.compactLines }), // what to save
      },
    ),
  );
}

const usePreferences = createPreferences();
console.log(`created:  saved ${localStorage.getItem("acme:preferences")}`);
usePreferences.getState().toggleCompactLines();
console.log(`toggled:  saved ${localStorage.getItem("acme:preferences")}`);

const afterReload = createPreferences(); // a new store reading the same storage
const { compactLines } = afterReload.getState();
const hydrated = afterReload.persist.hasHydrated();
console.log(`reloaded: compactLines ${compactLines}, hasHydrated ${hydrated}`);
await cleanup();
