# Glossary

One row per term, added in the session that defines it. Keep rows sorted
alphabetically by term. "Defined in section" is the section that teaches the term.

| Term | Defined in section | One-line definition |
| --- | --- | --- |
| children prop | 2.1.4 | The props.children field holding whatever is written between a component's opening and closing tags; usually typed as ReactNode. |
| commit phase | 2.1.5 | The step after the render phase in which React applies the rendered result to the DOM, changing only what differs. |
| component (function component) | 2.1.2 | A function that takes one props object and returns React elements describing UI; its name starts with a capital letter. |
| component identity | 2.2.3 | What React uses to match a component across renders: its type (compared with ===) plus its position (slot) among its parent's children, plus its key; same identity keeps DOM nodes and state. |
| fiber | 2.2.2 | React's internal record for one mounted component or DOM node (type, props, DOM node, remembered values) that new elements are compared against; an implementation detail, not a public API. |
| Fragment | 2.2.4 | `<>...</>` or `<Fragment>`: groups children without adding a DOM node; only `<Fragment key={id}>` can carry a key (for example dt/dd pairs in a list). |
| hydration | 2.1.5 | Attaching React to HTML the server already sent (hydrateRoot), reusing those DOM nodes instead of creating new ones; term only in 2.1. |
| JSX | 2.1.3 | A syntax extension to JavaScript for writing React elements as tags; compiled to function calls before it runs. |
| JSX escaping of text | 2.1.3 | React renders embedded strings as text, replacing characters such as < > and " with entities in children and attribute values. |
| JSX transform | 2.1.3 | The compile step that rewrites JSX tags into calls; the automatic runtime calls jsx() from react/jsx-runtime (tsconfig "jsx": "react-jsx"). |
| key | 2.2.4 | A string or number on an element that identifies it among its siblings; React matches list children by key, then type; must be unique among siblings, stable, taken from the data, and is not passed to the component as a prop. |
| mount | 2.2.3 | A component appearing at a place in the tree for the first time: React creates its DOM nodes and state; useState reads its initial value only then. |
| props | 2.1.4 | The single, read-only object React passes to a component; JSX attributes become its fields; typed with a TypeScript type. |
| pure rendering (idempotent components) | 2.1.6 | A component returns the same elements for the same props and performs no side effects while rendering, so calling it again changes nothing. |
| React element | 2.1.2 | A plain, immutable object ({ type, props, key }) describing one piece of UI; created by createElement or JSX. |
| reconciliation | 2.2.2 | React comparing the new element tree with the last committed one, place by place: a different type replaces the subtree, the same type is kept and updated. |
| remount | 2.2.3 | An unmount followed by a mount in the same update (for example after a type or slot change): the component looks the same but starts with fresh DOM and state. |
| render phase | 2.1.5 | The step in which React calls components and collects the elements they return; the DOM does not change yet. |
| rendering | 2.1.5 | React calling your components to find out what the screen should show; each update goes trigger, render, commit. |
| root (createRoot) | 2.1.5 | The place where React owns the DOM; createRoot(container) from react-dom/client creates it and root.render(element) renders into it. |
| side effect | 2.1.6 | A change a function makes that is visible outside it (writing outer variables, mutating inputs, DOM, logging, requests); forbidden during render. |
| state reset by key | 2.2.5 | Giving an element a key that changes (for example `key={order.id}`) so React unmounts the old component and mounts a fresh one, discarding all state and DOM below it. |
| Strict Mode | 2.1.6 | `<StrictMode>` from react: a development-only checker that calls each component twice per render to expose impurity; ignored in production builds. |
| unmount | 2.2.3 | A component leaving its place in the tree: React removes its DOM nodes and discards its state. |
| virtual DOM | 2.2.2 | Popular name for the element tree React holds in memory as a description of the DOM; misleading if read as "a faster DOM", since diffing is extra work on top of DOM writes. |
| Vite (dev server, build) | 2.1.7 | A build tool for web apps: its dev server compiles each module on request and updates the open page on save; `vite build` bundles the app for production into dist/. |
