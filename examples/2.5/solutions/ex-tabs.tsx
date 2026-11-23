// file: examples/2.5/solutions/ex-tabs.tsx
import { createContext, use, useState, type ReactNode } from "react";

type TabsState = { selected: string; select: (id: string) => void };
const TabsContext = createContext<TabsState | null>(null); // private

function useTabs(part: string): TabsState {
  const state = use(TabsContext);
  if (state === null) throw new Error(`<${part}> must be used inside <Tabs>`);
  return state;
}

// The root owns which tab is selected and provides it to every part inside.
export function Tabs({ initial, children }: { initial: string; children: ReactNode }) {
  const [selected, setSelected] = useState(initial);
  return (
    <TabsContext value={{ selected, select: setSelected }}>{children}</TabsContext>
  );
}

function TabsList({ children }: { children: ReactNode }) {
  useTabs("Tabs.List");
  return <div>{children}</div>;
}

function TabsTab({ id, children }: { id: string; children: ReactNode }) {
  const { selected, select } = useTabs("Tabs.Tab");
  return (
    <button aria-selected={selected === id} onClick={() => select(id)}>
      {children}
    </button>
  );
}

function TabsPanel({ id, children }: { id: string; children: ReactNode }) {
  const { selected } = useTabs("Tabs.Panel");
  return selected === id ? <section>{children}</section> : null;
}

Tabs.List = TabsList;
Tabs.Tab = TabsTab;
Tabs.Panel = TabsPanel;
