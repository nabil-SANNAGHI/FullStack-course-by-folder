# Glossary

One row per term, added in the session that defines it. Keep rows sorted
alphabetically by term. "Defined in section" is the section that teaches the term.

| Term | Defined in section | One-line definition |
| --- | --- | --- |
| action (reducer sense) | 2.3.4 | A plain object describing what happened, such as `{ type: "added", text }`, typed as a discriminated union on `type` and passed to dispatch; not the React 19 Action of Chapter 2.8. |
| batching | 2.3.3 | React waiting until an event handler finishes, then processing all queued state updates in one render; since React 18 also for updates in timeouts, promises and native handlers (automatic batching). |
| children prop | 2.1.4 | The props.children field holding whatever is written between a component's opening and closing tags; usually typed as ReactNode. |
| cleanup (cleanup function) | 2.4.2 | The function an effect's setup returns; React calls it before the next setup (with the old values) and on unmount, to undo what setup did. |
| client state | 2.6.2 | Data the browser owns and is the source of truth for (form drafts, the open tab, the cart before checkout, UI preferences); it changes only when this user acts. Kept in useState, useReducer, context or a store. |
| commit phase | 2.1.5 | The step after the render phase in which React applies the rendered result to the DOM, changing only what differs. |
| component (function component) | 2.1.2 | A function that takes one props object and returns React elements describing UI; its name starts with a capital letter. |
| component identity | 2.2.3 | What React uses to match a component across renders: its type (compared with ===) plus its position (slot) among its parent's children, plus its key; same identity keeps DOM nodes and state. |
| compound components | 2.5.5 | A set of components designed to be used together (for example `Disclosure`, `Disclosure.Button`, `Disclosure.Panel`; like HTML `<select>` and `<option>`) that share implicit state through a private context provided by the root: the user arranges the parts in JSX, the root keeps the state, and each part throws outside its root. |
| composition | 2.5.2 | Building a component from pieces its parent passes in as elements (children or slot props typed ReactNode, such as title), so the component that owns the data renders the leaf and middle layers only place what they receive. |
| context | 2.5.3 | A way for a component to make a value available to every component below it in the tree without passing props; a reader gets the value of the nearest provider above it in the component tree, or the default when there is none. |
| context provider (`<Context>` provider) | 2.5.3 | The context object rendered as an element, `<TenantContext value={tenant}>`, providing that value to its subtree; a nested provider overrides it; new in React 19 (earlier: `<Context.Provider>`, still working in 19.3.1). |
| controlled input | 2.3.5 | An input whose `value` prop comes from React state and whose onChange writes every edit back to that state, so the field always shows what the state says; lets you format or validate each keystroke. |
| createContext | 2.5.3 | `createContext<T>(defaultValue)`, called once at module level, returns a context object; the default is a fixed fallback used only when no provider is above the reader, `null` when no meaningful default exists; @types/react 19 requires the argument. |
| custom hook | 2.4.6 | A function whose name starts with `use` and that calls other hooks; it shares logic, not state: every call gets its own state and effects, and its hook calls run in the calling component's call order. |
| dependency array | 2.4.2 | The second argument of useEffect listing the props and state the setup reads; React compares each entry with Object.is and reruns (cleanup, then setup) when one changed; no array means after every commit, [] means after mount only. |
| derived state | 2.3.5 | A value computed during render from props and state (a cart total, a count, a filtered list) instead of being stored, so it can never disagree with its inputs. |
| effect | 2.4.2 | Code React runs after a commit to synchronize a component with an external system, declared with useEffect; it runs because the component is on screen, not because the user acted. |
| Effect Event | 2.4.3 | A function created with useEffectEvent that always sees the latest props and state, is called only from inside effects, and is not reactive, so it is not listed as a dependency. |
| event handler | 2.3.2 | A function passed as a prop such as onClick or onChange that React calls when the user acts; it runs outside rendering, so it may cause side effects such as requesting a state update. |
| external system | 2.4.2 | Anything React does not control: browser APIs, timers, network connections, storage, third-party widgets. |
| fiber | 2.2.2 | React's internal record for one mounted component or DOM node (type, props, DOM node, remembered values) that new elements are compared against; an implementation detail, not a public API. |
| Fragment | 2.2.4 | `<>...</>` or `<Fragment>`: groups children without adding a DOM node; only `<Fragment key={id}>` can carry a key (for example dt/dd pairs in a list). |
| Fragment ref (FragmentInstance) | 2.4.5 | A ref on `<Fragment ref={r}>` (not the `<>` shorthand; stable since React 19.3): React sets it to a FragmentInstance whose methods (focus, addEventListener, observeUsing and others) act on the Fragment's DOM children without a wrapper element. |
| higher-order component (HOC) | 2.5.6 | A function that takes a component and returns a new component rendering it with extra props or behavior (`withTenant(Price)` injecting `tenant`, typed with `ComponentType<P>` and `Omit`); call it at module level, since a call during render creates a new component type and remounts it; mostly replaced by custom hooks. |
| hook | 2.3.2 | A function whose name starts with `use` that lets a component use a React feature (state, and later effects, refs and context); React matches hook calls to stored data by call order. |
| hydration | 2.1.5 | Attaching React to HTML the server already sent (hydrateRoot), reusing those DOM nodes instead of creating new ones; term only in 2.1. |
| immutable update | 2.3.4 | Producing a new object or array for every value that changes (spread, map, filter, with, toSorted) while sharing unchanged parts, instead of modifying the old value. |
| JSX | 2.1.3 | A syntax extension to JavaScript for writing React elements as tags; compiled to function calls before it runs. |
| JSX escaping of text | 2.1.3 | React renders embedded strings as text, replacing characters such as < > and " with entities in children and attribute values. |
| JSX transform | 2.1.3 | The compile step that rewrites JSX tags into calls; the automatic runtime calls jsx() from react/jsx-runtime (tsconfig "jsx": "react-jsx"). |
| key | 2.2.4 | A string or number on an element that identifies it among its siblings; React matches list children by key, then type; must be unique among siblings, stable, taken from the data, and is not passed to the component as a prop. |
| lazy initializer | 2.3.2 | A function passed to useState instead of a value, `useState(() => compute())`; React calls it only at mount, so an expensive initial value is not recomputed on every render. |
| lifting state up | 2.3.5 | Moving state that several components need to their closest common parent, passing the value down as props and callbacks (such as onQueryChange) down for children to request changes; one source of truth. |
| mount | 2.2.3 | A component appearing at a place in the tree for the first time: React creates its DOM nodes and state; useState reads its initial value only then. |
| prop drilling | 2.5.2 | Passing a prop through components that do not use it, only so that a deeper component can; every middle layer must accept and forward it, and one can drop it silently. |
| props | 2.1.4 | The single, read-only object React passes to a component; JSX attributes become its fields; typed with a TypeScript type. |
| pure rendering (idempotent components) | 2.1.6 | A component returns the same elements for the same props and performs no side effects while rendering, so calling it again changes nothing. |
| race condition in effects (stale response) | 2.4.3 | Two runs of one effect have overlapping async work and the older one finishes last, overwriting the newer result with a stale response; fixed with an ignore flag set in cleanup or an AbortController aborted in cleanup. |
| React element | 2.1.2 | A plain, immutable object ({ type, props, key }) describing one piece of UI; created by createElement or JSX. |
| reactive value | 2.4.3 | A prop, a piece of state, or anything computed from them during render; every reactive value an effect reads belongs in its dependency array. |
| reconciliation | 2.2.2 | React comparing the new element tree with the last committed one, place by place: a different type replaces the subtree, the same type is kept and updated. |
| reducer | 2.3.4 | A pure function `(state, action) => nextState` that holds a component's update rules; returning the same state object means nothing changed. |
| ref | 2.4.4 | A plain object `{ current }` that React keeps for a component between renders; changing `current` does not re-render; read or write it in handlers and effects, not during render (except one-time initialization). |
| ref as a prop | 2.4.4 | Since React 19, a function component receives `ref` like any other prop and can pass it to a DOM element, so a parent reaches a node inside the child; replaces `forwardRef` for function components. |
| ref callback | 2.4.4 | A function passed as `ref`: React calls it with the node after attaching it and, since React 19, runs the cleanup it returns when the node detaches (without a cleanup, React calls it with null); used to register a list of nodes in a Map. |
| remount | 2.2.3 | An unmount followed by a mount in the same update (for example after a type or slot change): the component looks the same but starts with fresh DOM and state. |
| render props (render prop) | 2.5.6 | A prop whose value is a function returning React elements (`renderItem`, or `children` as a function), called by the component with data it owns so its user decides what to render; still the best fit for per-item rendering in generic components. |
| render phase | 2.1.5 | The step in which React calls components and collects the elements they return; the DOM does not change yet. |
| rendering | 2.1.5 | React calling your components to find out what the screen should show; each update goes trigger, render, commit. |
| root (createRoot) | 2.1.5 | The place where React owns the DOM; createRoot(container) from react-dom/client creates it and root.render(element) renders into it. |
| Rules of Hooks | 2.3.2 | Call hooks only at the top level of a component or custom hook, never inside conditions, loops, nested functions, event handlers or after an early return, so the call order is the same on every render. |
| server state | 2.6.2 | Data whose source of truth lives elsewhere (a server, a database); the client holds only a possibly out-of-date copy that is fetched asynchronously, shared with other users, changed without this client knowing and may fail to load, so it needs loading and error states, a shared cache, staleness rules, updates after writes and race handling. |
| side effect | 2.1.6 | A change a function makes that is visible outside it (writing outer variables, mutating inputs, DOM, logging, requests); forbidden during render. |
| snapshot (state as a snapshot) | 2.3.3 | Within one render, state is a constant: handlers created during that render keep its values, and calling a setter changes only what the next render sees. |
| state | 2.3.2 | Data a component remembers between renders, kept by React on the component's fiber at its place in the tree; changing it through its setter re-renders the component. |
| state reset by key | 2.2.5 | Giving an element a key that changes (for example `key={order.id}`) so React unmounts the old component and mounts a fresh one, discarding all state and DOM below it. |
| Strict Mode | 2.1.6 | `<StrictMode>` from react: a development-only checker that calls each component twice per render to expose impurity; ignored in production builds; since React 18 it also runs each effect setup, cleanup, setup on mount (Section 2.4.2). |
| uncontrolled input | 2.3.5 | An input that keeps its value in the DOM, given a starting value with `defaultValue` and read when needed (for example from the form on submit); typing does not re-render the component. |
| unmount | 2.2.3 | A component leaving its place in the tree: React removes its DOM nodes and discards its state. |
| updater function | 2.3.3 | A function passed to a setter instead of a value, `setN((x) => x + 1)`; React calls it during the next render with the result of the previous queued update. |
| use(context) | 2.5.3 | `use(SomeContext)` reads the nearest provider's value (or the default) during render; unlike hooks it may be called in conditions, loops and after an early return, but only while a component or hook renders. See also useContext, the older hook form, which follows the Rules of Hooks. |
| useEffect | 2.4.2 | The hook `useEffect(setup, dependencies?)`: React runs setup after the commit (in a browser usually after the paint), never during render; setup may return a cleanup. |
| useEffectEvent | 2.4.3 | The hook `useEffectEvent(fn)` (stable since React 19.2) that returns an Effect Event; call it only from effects, never during render or passed to other components; its identity changes every render. |
| useImperativeHandle | 2.4.5 | The hook `useImperativeHandle(ref, () => handle, deps?)`: sets a parent's ref (received as a prop) to an object of methods the component chooses, such as `{ focus, reset }`, instead of its DOM node; for commands, not data. |
| useLayoutEffect | 2.4.5 | The hook `useLayoutEffect(setup, dependencies?)`: same signature as useEffect, but React runs it after changing the DOM and before the browser paints, blocking the paint; for measuring layout; does not run on the server. |
| useReducer | 2.3.4 | The hook `const [state, dispatch] = useReducer(reducer, initialArg, init?)`; dispatch(action) queues the action, and React runs it through the reducer during the next render, batched like setter calls. |
| useRef | 2.4.4 | The hook `const ref = useRef(initial)` that returns the same ref object on every render; `useRef<HTMLInputElement>(null)` is the DOM-ref form, and @types/react 19 requires the argument. |
| useState | 2.3.2 | The hook `const [value, setValue] = useState(initial)`: returns the stored value on each render and a setter that stores a new value and schedules a re-render; the initial value is read only at mount. |
| virtual DOM | 2.2.2 | Popular name for the element tree React holds in memory as a description of the DOM; misleading if read as "a faster DOM", since diffing is extra work on top of DOM writes. |
| Vite (dev server, build) | 2.1.7 | A build tool for web apps: its dev server compiles each module on request and updates the open page on save; `vite build` bundles the app for production into dist/. |
