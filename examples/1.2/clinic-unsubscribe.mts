// file: examples/1.2/clinic-unsubscribe.mts
// A tiny change registry: panels subscribe to order changes and unsubscribe on close.
interface Panel {
  refreshes: number;
  refresh(this: Panel): void;
}

const panel: Panel = {
  refreshes: 0,
  refresh() {
    this.refreshes++;
  },
};

// a Set holds unique values: add, delete (true if it removed one) and size
const listeners = new Set<() => void>();
const notify = (): void => listeners.forEach((listener) => listener());

listeners.add(panel.refresh.bind(panel)); // subscribe
listeners.delete(panel.refresh.bind(panel)); // bug: a second, different function
notify(); // the closed panel still refreshes
console.log("broken:", listeners.size, panel.refreshes);
console.log("same function:", panel.refresh.bind(panel) === panel.refresh.bind(panel));

listeners.clear(); // empty the registry for the fixed version
const onChange = panel.refresh.bind(panel); // bind once, keep the reference
listeners.add(onChange);
console.log("removed:", listeners.delete(onChange), listeners.size);
