# Outline

Chapters are numbered within Parts. Each chapter's detailed section list (X.Y.1,
X.Y.2, ...) is added here by write-section before the chapter's first section is
written, and the addition is recorded in course/decisions.md.

Status of each chapter lives in course/progress.md, not here.

## Part 01 — JavaScript & TypeScript (book/01-javascript-typescript/)

- 1.1 Values, Scope & Closures
  - 1.1.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 1.1.01-why-this-matters.md
  - 1.1.2 Values: primitives and references (core) -> 1.1.02-values-primitives-references.md
  - 1.1.3 Bindings: let, const, var, hoisting and the temporal dead zone (core) -> 1.1.03-bindings-hoisting-tdz.md
  - 1.1.4 Scope, lexical scope and the scope chain (core) -> 1.1.04-scope-and-scope-chain.md
  - 1.1.5 Closures (core) -> 1.1.05-closures.md
  - 1.1.6 Stale closures (core) -> 1.1.06-stale-closures.md
  - 1.1.7 Testing with node:test and node:assert/strict (core) -> 1.1.07-node-test.md
  - 1.1.8 Guided lab: per-tenant order numbers (guided lab) -> 1.1.08-lab-order-numbers.md
  - 1.1.9 Common mistakes and debugging clinic (debugging clinic) -> 1.1.09-debugging-clinic.md
  - 1.1.10 Exercises (exercises) -> 1.1.10-exercises.md
  - 1.1.11 Interview questions (interview) -> 1.1.11-interview.md
  - 1.1.12 Self-check quiz (quiz) -> 1.1.12-quiz.md
  - 1.1.13 Summary, cheat sheet and further reading (summary) -> 1.1.13-summary.md
  - 1.1.14 Answer Key (answer key) -> 1.1.14-answer-key.md
- 1.2 Functions, "this" & Functional Techniques
  - 1.2.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 1.2.01-why-this-matters.md
  - 1.2.2 Functions as values: first-class functions, higher-order functions and callbacks (core) -> 1.2.02-functions-as-values.md
  - 1.2.3 How "this" is decided: the binding rules, call, apply and bind (core) -> 1.2.03-this-binding-rules.md
  - 1.2.4 Arrow functions and lexical "this" (core) -> 1.2.04-arrow-functions-lexical-this.md
  - 1.2.5 Pure functions and side effects (core) -> 1.2.05-pure-functions-side-effects.md
  - 1.2.6 Composition, currying and partial application (core) -> 1.2.06-composition-currying.md
  - 1.2.7 Debounce and throttle (core) -> 1.2.07-debounce-throttle.md
  - 1.2.8 Guided lab: pure pricing rules (guided lab) -> 1.2.08-lab-pricing-rules.md
  - 1.2.9 Common mistakes and debugging clinic (debugging clinic) -> 1.2.09-debugging-clinic.md
  - 1.2.10 Exercises (exercises) -> 1.2.10-exercises.md
  - 1.2.11 Interview questions (interview) -> 1.2.11-interview.md
  - 1.2.12 Self-check quiz (quiz) -> 1.2.12-quiz.md
  - 1.2.13 Summary, cheat sheet and further reading (summary) -> 1.2.13-summary.md
  - 1.2.14 Answer Key (answer key) -> 1.2.14-answer-key.md
- 1.3 Objects, Prototypes, Classes & Proxies
  - 1.3.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 1.3.01-why-this-matters.md
  - 1.3.2 Properties in depth: descriptors, getters and setters (core) -> 1.3.02-properties-descriptors-accessors.md
  - 1.3.3 Prototypes and the prototype chain (core) -> 1.3.03-prototypes.md
  - 1.3.4 Classes: constructors, inheritance and static members (core) -> 1.3.04-classes.md
  - 1.3.5 Private state: #private fields and TypeScript modifiers (core) -> 1.3.05-private-state.md
  - 1.3.6 Immutability: Object.freeze, shallow and deep copies (core) -> 1.3.06-immutability-copies.md
  - 1.3.7 Proxies, Reflect and traps (core) -> 1.3.07-proxies-reflect.md
  - 1.3.8 Guided lab: the Order class and a read-only view for plugins (guided lab) -> 1.3.08-lab-order-class.md
  - 1.3.9 Common mistakes and debugging clinic (debugging clinic) -> 1.3.09-debugging-clinic.md
  - 1.3.10 Exercises (exercises) -> 1.3.10-exercises.md
  - 1.3.11 Interview questions (interview) -> 1.3.11-interview.md
  - 1.3.12 Self-check quiz (quiz) -> 1.3.12-quiz.md
  - 1.3.13 Summary, cheat sheet and further reading (summary) -> 1.3.13-summary.md
  - 1.3.14 Answer Key (answer key) -> 1.3.14-answer-key.md
- 1.4 Types, Coercion, Numbers, Strings & Dates
  - 1.4.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 1.4.01-why-this-matters.md
  - 1.4.2 Primitive types, typeof and symbols (core) -> 1.4.02-primitives-typeof-symbols.md
  - 1.4.3 Type coercion and equality (core) -> 1.4.03-coercion-equality.md
  - 1.4.4 Numbers: IEEE 754 doubles, safe integers and BigInt (core) -> 1.4.04-numbers-bigint.md
  - 1.4.5 Money: minor units, rounding policies and Intl.NumberFormat (core) -> 1.4.05-money-rounding.md
  - 1.4.6 Strings: code units, code points and graphemes (core) -> 1.4.06-strings-unicode.md
  - 1.4.7 Dates and time: Temporal, time zones and Intl.DateTimeFormat (core) -> 1.4.07-dates-temporal.md
  - 1.4.8 Guided lab: a shared money module and business dates (guided lab) -> 1.4.08-lab-money-dates.md
  - 1.4.9 Common mistakes and debugging clinic (debugging clinic) -> 1.4.09-debugging-clinic.md
  - 1.4.10 Exercises (exercises) -> 1.4.10-exercises.md
  - 1.4.11 Interview questions (interview) -> 1.4.11-interview.md
  - 1.4.12 Self-check quiz (quiz) -> 1.4.12-quiz.md
  - 1.4.13 Summary, cheat sheet and further reading (summary) -> 1.4.13-summary.md
  - 1.4.14 Answer Key (answer key) -> 1.4.14-answer-key.md
- 1.5 Collections, Iterators & Generators
  - 1.5.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 1.5.01-why-this-matters.md
  - 1.5.2 Arrays in depth: methods, sorting and change-by-copy (core) -> 1.5.02-array-methods-sorting.md
  - 1.5.3 Map, Set and grouping (core) -> 1.5.03-map-set-grouping.md
  - 1.5.4 Iterables and the iterator protocol (core) -> 1.5.04-iteration-protocol.md
  - 1.5.5 Generators and lazy evaluation (core) -> 1.5.05-generators-lazy.md
  - 1.5.6 Iterator helpers: lazy pipelines (core) -> 1.5.06-iterator-helpers.md
  - 1.5.7 Guided lab: an in-memory order index and lazy pagination (guided lab) -> 1.5.07-lab-order-index.md
  - 1.5.8 Common mistakes and debugging clinic (debugging clinic) -> 1.5.08-debugging-clinic.md
  - 1.5.9 Exercises (exercises) -> 1.5.09-exercises.md
  - 1.5.10 Interview questions (interview) -> 1.5.10-interview.md
  - 1.5.11 Self-check quiz (quiz) -> 1.5.11-quiz.md
  - 1.5.12 Summary, cheat sheet and further reading (summary) -> 1.5.12-summary.md
  - 1.5.13 Answer Key (answer key) -> 1.5.13-answer-key.md
- 1.6 Asynchronous JavaScript: Event Loop, Promises & Async/Await
- 1.7 Error Handling, Cancellation & Resource Management
- 1.8 Modules: ESM, CommonJS & Bundling
- 1.9 Memory, Garbage Collection & Runtime Performance
- 1.10 TypeScript Foundations: Structural Typing, Inference & Narrowing
- 1.11 Generics & Type-Level Programming
- 1.12 TypeScript in Practice: tsconfig, Declaration Files & Runtime Validation

## Part 02 — React (book/02-react/)

- 2.1 React's Mental Model: Components, JSX & Rendering
  - 2.1.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.1.01-why-this-matters.md
  - 2.1.2 Components and React elements (core) -> 2.1.02-components-and-elements.md
  - 2.1.3 JSX and the JSX transform (core) -> 2.1.03-jsx-and-the-transform.md
  - 2.1.4 Props and the children prop (core) -> 2.1.04-props-and-children.md
  - 2.1.5 Rendering: the render phase, the commit phase and the root (core) -> 2.1.05-rendering-and-the-root.md
  - 2.1.6 Pure rendering and Strict Mode (core) -> 2.1.06-pure-rendering-strict-mode.md
  - 2.1.7 Guided lab: the Acme Orders app shell and product catalog (guided lab) -> 2.1.07-lab-app-shell-catalog.md
  - 2.1.8 Common mistakes and debugging clinic (debugging clinic) -> 2.1.08-debugging-clinic.md
  - 2.1.9 Exercises (exercises) -> 2.1.09-exercises.md
  - 2.1.10 Interview questions (interview) -> 2.1.10-interview.md
  - 2.1.11 Self-check quiz (quiz) -> 2.1.11-quiz.md
  - 2.1.12 Summary, cheat sheet and further reading (summary) -> 2.1.12-summary.md
  - 2.1.13 Answer Key (answer key) -> 2.1.13-answer-key.md
- 2.2 Reconciliation, Keys & Component Identity
  - 2.2.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.2.01-why-this-matters.md
  - 2.2.2 Reconciliation and the virtual DOM (core) -> 2.2.02-reconciliation-virtual-dom.md
  - 2.2.3 Component identity: type and position in the tree (core) -> 2.2.03-component-identity.md
  - 2.2.4 Keys in lists and Fragments (core) -> 2.2.04-keys-and-fragments.md
  - 2.2.5 Resetting state on purpose with a key (core) -> 2.2.05-resetting-state-with-key.md
  - 2.2.6 Guided lab: cart lines with stable keys (guided lab) -> 2.2.06-lab-cart-lines.md
  - 2.2.7 Common mistakes and debugging clinic (debugging clinic) -> 2.2.07-debugging-clinic.md
  - 2.2.8 Exercises (exercises) -> 2.2.08-exercises.md
  - 2.2.9 Interview questions (interview) -> 2.2.09-interview.md
  - 2.2.10 Self-check quiz (quiz) -> 2.2.10-quiz.md
  - 2.2.11 Summary, cheat sheet and further reading (summary) -> 2.2.11-summary.md
  - 2.2.12 Answer Key (answer key) -> 2.2.12-answer-key.md
- 2.3 State: useState, useReducer & State Design
  - 2.3.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.3.01-why-this-matters.md
  - 2.3.2 State and useState: a component's memory (core) -> 2.3.02-state-and-usestate.md
  - 2.3.3 State as a snapshot: updater functions and batching (core) -> 2.3.03-snapshots-updaters-batching.md
  - 2.3.4 Immutable updates and useReducer (core) -> 2.3.04-immutable-updates-usereducer.md
  - 2.3.5 State design: derived state, lifting state up and controlled inputs (core) -> 2.3.05-state-design.md
  - 2.3.6 Guided lab: the cart reducer and totals (guided lab) -> 2.3.06-lab-cart-reducer.md
  - 2.3.7 Common mistakes and debugging clinic (debugging clinic) -> 2.3.07-debugging-clinic.md
  - 2.3.8 Exercises (exercises) -> 2.3.08-exercises.md
  - 2.3.9 Interview questions (interview) -> 2.3.09-interview.md
  - 2.3.10 Self-check quiz (quiz) -> 2.3.10-quiz.md
  - 2.3.11 Summary, cheat sheet and further reading (summary) -> 2.3.11-summary.md
  - 2.3.12 Answer Key (answer key) -> 2.3.12-answer-key.md
- 2.4 Effects, Refs & Synchronizing with External Systems
  - 2.4.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.4.01-why-this-matters.md
  - 2.4.2 Effects: synchronizing with an external system (core) -> 2.4.02-effects-and-cleanup.md
  - 2.4.3 Dependencies, race conditions and Effect Events (core) -> 2.4.03-dependencies-races-effect-events.md
  - 2.4.4 Refs: values that do not render, and DOM nodes (core) -> 2.4.04-refs.md
  - 2.4.5 Layout effects and imperative escape hatches (core) -> 2.4.05-layout-effects-imperative-handles.md
  - 2.4.6 Custom hooks: reusing stateful logic (core) -> 2.4.06-custom-hooks.md
  - 2.4.7 Guided lab: a per-tenant persisted cart and focus after add (guided lab) -> 2.4.07-lab-persisted-cart.md
  - 2.4.8 Common mistakes and debugging clinic (debugging clinic) -> 2.4.08-debugging-clinic.md
  - 2.4.9 Exercises (exercises) -> 2.4.09-exercises.md
  - 2.4.10 Interview questions (interview) -> 2.4.10-interview.md
  - 2.4.11 Self-check quiz (quiz) -> 2.4.11-quiz.md
  - 2.4.12 Summary, cheat sheet and further reading (summary) -> 2.4.12-summary.md
  - 2.4.13 Answer Key (answer key) -> 2.4.13-answer-key.md
- 2.5 Context, Composition & Component Patterns
  - 2.5.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.5.01-why-this-matters.md
  - 2.5.2 Prop drilling and composition (core) -> 2.5.02-prop-drilling-composition.md
  - 2.5.3 Context: createContext, the provider and use (core) -> 2.5.03-context.md
  - 2.5.4 Context in practice: provider hooks, splitting and re-renders (core) -> 2.5.04-context-in-practice.md
  - 2.5.5 Compound components (core) -> 2.5.05-compound-components.md
  - 2.5.6 Render props and higher-order components (core) -> 2.5.06-render-props-hocs.md
  - 2.5.7 Guided lab: tenant context and a compound OrderTable (guided lab) -> 2.5.07-lab-tenant-context-order-table.md
  - 2.5.8 Common mistakes and debugging clinic (debugging clinic) -> 2.5.08-debugging-clinic.md
  - 2.5.9 Exercises (exercises) -> 2.5.09-exercises.md
  - 2.5.10 Interview questions (interview) -> 2.5.10-interview.md
  - 2.5.11 Self-check quiz (quiz) -> 2.5.11-quiz.md
  - 2.5.12 Summary, cheat sheet and further reading (summary) -> 2.5.12-summary.md
  - 2.5.13 Answer Key (answer key) -> 2.5.13-answer-key.md
- 2.6 Server State & Data Fetching
  - 2.6.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.6.01-why-this-matters.md
  - 2.6.2 Server state vs client state (core) -> 2.6.02-server-vs-client-state.md
  - 2.6.3 TanStack Query: the query client, useQuery and query keys (core) -> 2.6.03-tanstack-query-basics.md
  - 2.6.4 The cache lifecycle: staleTime, gcTime and invalidation (core) -> 2.6.04-cache-lifecycle.md
  - 2.6.5 Mutations and optimistic updates (core) -> 2.6.05-mutations-optimistic.md
  - 2.6.6 Request waterfalls and prefetching (core) -> 2.6.06-waterfalls-prefetching.md
  - 2.6.7 Guided lab: a fake API, product and order queries, placing an order (guided lab) -> 2.6.07-lab-fake-api-queries.md
  - 2.6.8 Common mistakes and debugging clinic (debugging clinic) -> 2.6.08-debugging-clinic.md
  - 2.6.9 Exercises (exercises) -> 2.6.09-exercises.md
  - 2.6.10 Interview questions (interview) -> 2.6.10-interview.md
  - 2.6.11 Self-check quiz (quiz) -> 2.6.11-quiz.md
  - 2.6.12 Summary, cheat sheet and further reading (summary) -> 2.6.12-summary.md
  - 2.6.13 Answer Key (answer key) -> 2.6.13-answer-key.md
- 2.7 Suspense, Transitions & Concurrent Rendering
  - 2.7.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.7.01-why-this-matters.md
  - 2.7.2 Suspense and use: suspending and fallbacks (core) -> 2.7.02-suspense-and-use.md
  - 2.7.3 Error boundaries and suspense queries (core) -> 2.7.03-error-boundaries.md
  - 2.7.4 Transitions and concurrent rendering (core) -> 2.7.04-transitions-concurrent.md
  - 2.7.5 Deferred values with useDeferredValue (core) -> 2.7.05-use-deferred-value.md
  - 2.7.6 Code splitting with lazy, and Activity (core) -> 2.7.06-lazy-and-activity.md
  - 2.7.7 View transitions: ViewTransition and addTransitionType (core) -> 2.7.07-view-transitions.md
  - 2.7.8 Guided lab: order history with Suspense, error boundaries and deferred search (guided lab) -> 2.7.08-lab-order-history.md
  - 2.7.9 Common mistakes and debugging clinic (debugging clinic) -> 2.7.09-debugging-clinic.md
  - 2.7.10 Exercises (exercises) -> 2.7.10-exercises.md
  - 2.7.11 Interview questions (interview) -> 2.7.11-interview.md
  - 2.7.12 Self-check quiz (quiz) -> 2.7.12-quiz.md
  - 2.7.13 Summary, cheat sheet and further reading (summary) -> 2.7.13-summary.md
  - 2.7.14 Answer Key (answer key) -> 2.7.14-answer-key.md
- 2.8 Forms & Actions: useActionState, useOptimistic & Validation
  - 2.8.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.8.01-why-this-matters.md
  - 2.8.2 Actions and the form action prop (core) -> 2.8.02-actions-and-forms.md
  - 2.8.3 useActionState: results, errors and pending state (core) -> 2.8.03-use-action-state.md
  - 2.8.4 useFormStatus and progressive enhancement (core) -> 2.8.04-form-status-progressive.md
  - 2.8.5 Optimistic UI with useOptimistic (core) -> 2.8.05-use-optimistic.md
  - 2.8.6 Schema validation with Zod and Standard Schema (core) -> 2.8.06-schema-validation.md
  - 2.8.7 Guided lab: a validated checkout form with optimistic feedback (guided lab) -> 2.8.07-lab-checkout-form.md
  - 2.8.8 Common mistakes and debugging clinic (debugging clinic) -> 2.8.08-debugging-clinic.md
  - 2.8.9 Exercises (exercises) -> 2.8.09-exercises.md
  - 2.8.10 Interview questions (interview) -> 2.8.10-interview.md
  - 2.8.11 Self-check quiz (quiz) -> 2.8.11-quiz.md
  - 2.8.12 Summary, cheat sheet and further reading (summary) -> 2.8.12-summary.md
  - 2.8.13 Answer Key (answer key) -> 2.8.13-answer-key.md
- 2.9 Client State Management at Scale
  - 2.9.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.9.01-why-this-matters.md
  - 2.9.2 Where client state lives: colocation and the URL (core) -> 2.9.02-colocation-url-state.md
  - 2.9.3 External stores and useSyncExternalStore (core) -> 2.9.03-external-stores.md
  - 2.9.4 Zustand: stores, selectors and useShallow (core) -> 2.9.04-zustand.md
  - 2.9.5 Persisted and scoped stores (core) -> 2.9.05-persist-scoped-stores.md
  - 2.9.6 Redux Toolkit, react-redux and Immer (core) -> 2.9.06-redux-toolkit-immer.md
  - 2.9.7 Guided lab: the cart and preferences in Zustand stores (guided lab) -> 2.9.07-lab-zustand-cart.md
  - 2.9.8 Common mistakes and debugging clinic (debugging clinic) -> 2.9.08-debugging-clinic.md
  - 2.9.9 Exercises (exercises) -> 2.9.09-exercises.md
  - 2.9.10 Interview questions (interview) -> 2.9.10-interview.md
  - 2.9.11 Self-check quiz (quiz) -> 2.9.11-quiz.md
  - 2.9.12 Summary, cheat sheet and further reading (summary) -> 2.9.12-summary.md
  - 2.9.13 Answer Key (answer key) -> 2.9.13-answer-key.md
- 2.10 Performance: React Compiler, Memoization & Profiling
  - 2.10.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.10.01-why-this-matters.md
  - 2.10.2 Measuring renders: the Profiler API and React DevTools (core) -> 2.10.02-profiling.md
  - 2.10.3 Skipping re-renders with memo (core) -> 2.10.03-memo.md
  - 2.10.4 useMemo and useCallback (core) -> 2.10.04-usememo-usecallback.md
  - 2.10.5 React Compiler: automatic memoization (core) -> 2.10.05-react-compiler.md
  - 2.10.6 Adopting the compiler: setup, directives and bail-outs (core) -> 2.10.06-adopting-the-compiler.md
  - 2.10.7 Virtualization: rendering only the visible rows (core) -> 2.10.07-virtualization.md
  - 2.10.8 Guided lab: a 5,000-row order table, measured, windowed and compiled (guided lab) -> 2.10.08-lab-virtual-order-table.md
  - 2.10.9 Common mistakes and debugging clinic (debugging clinic) -> 2.10.09-debugging-clinic.md
  - 2.10.10 Exercises (exercises) -> 2.10.10-exercises.md
  - 2.10.11 Interview questions (interview) -> 2.10.11-interview.md
  - 2.10.12 Self-check quiz (quiz) -> 2.10.12-quiz.md
  - 2.10.13 Summary, cheat sheet and further reading (summary) -> 2.10.13-summary.md
  - 2.10.14 Answer Key (answer key) -> 2.10.14-answer-key.md
- 2.11 Accessibility, Styling & Design Systems
  - 2.11.1 Why this matters, objectives and prerequisites (why this matters; objectives and prerequisites) -> 2.11.01-why-this-matters.md
  - 2.11.2 Semantic HTML, ARIA roles and the accessibility tree (core) -> 2.11.02-semantics-and-roles.md
  - 2.11.3 Accessible names, descriptions and error messages (core) -> 2.11.03-names-and-errors.md
  - 2.11.4 Focus management and keyboard navigation (core) -> 2.11.04-focus-and-keyboard.md
  - 2.11.5 Accessible modal dialogs with `<dialog>` (core) -> 2.11.05-dialogs.md
  - 2.11.6 Styling with CSS Modules (core) -> 2.11.06-css-modules.md
  - 2.11.7 Design tokens and design-system primitives (core) -> 2.11.07-tokens-and-primitives.md
  - 2.11.8 Guided lab: Button, Field and Dialog for Acme Orders (guided lab) -> 2.11.08-lab-design-system.md
  - 2.11.9 Common mistakes and debugging clinic (debugging clinic) -> 2.11.09-debugging-clinic.md
  - 2.11.10 Exercises (exercises) -> 2.11.10-exercises.md
  - 2.11.11 Interview questions (interview) -> 2.11.11-interview.md
  - 2.11.12 Self-check quiz (quiz) -> 2.11.12-quiz.md
  - 2.11.13 Summary, cheat sheet and further reading (summary) -> 2.11.13-summary.md
  - 2.11.14 Answer Key (answer key) -> 2.11.14-answer-key.md

## Part 03 — Next.js (book/03-nextjs/)

- 3.1 App Router Architecture & Routing
- 3.2 Server Components, Client Components & Boundaries
- 3.3 Layouts, Loading, Error & Not-Found UI
- 3.4 Data Fetching & Rendering Strategies
- 3.5 Caching: Cache Components, "use cache" & Revalidation
- 3.6 Server Actions & Mutations
- 3.7 Route Handlers & Backend-for-Frontend Patterns
- 3.8 Proxy (Middleware), Authentication & Multi-Tenant Routing
- 3.9 Metadata, SEO, Internationalization, Images & Fonts
- 3.10 Performance & Core Web Vitals
- 3.11 Deployment, Self-Hosting & Production Security

## Part 04 — Node.js (book/04-nodejs/)

- 4.1 Node Architecture: V8, libuv & Event Loop Phases
- 4.2 Blocking Code, the Thread Pool & Worker Threads
- 4.3 Buffers, Encodings & Binary Data
- 4.4 Streams & Backpressure
- 4.5 File System & Process I/O
- 4.6 EventEmitter, Async Hooks & AsyncLocalStorage
- 4.7 HTTP, Networking & the Fetch API
- 4.8 Configuration, Logging & Error Strategy
- 4.9 Child Processes, Clustering & Scaling a Node Process
- 4.10 Diagnostics: Profiling, Heap Snapshots & Memory Leaks
- 4.11 Graceful Shutdown, Health Checks & Running in Containers

## Part 05 — Express & NestJS (book/05-express-nestjs/)

- 5.1 Express Internals: Middleware, Routing & the Request Lifecycle
- 5.2 Express Error Handling, Validation & Project Structure
- 5.3 NestJS Architecture: Modules, Providers & Dependency Injection
- 5.4 Controllers, DTOs & Validation with Standard Schema
- 5.5 The Request Pipeline: Middleware, Guards, Interceptors, Pipes & Filters
- 5.6 Configuration, Request Context & Multi-Tenancy in NestJS
- 5.7 Data Access in NestJS
- 5.8 Background Jobs, Scheduling & Queues
- 5.9 Microservices & Transports
- 5.10 NestJS in Production: Observability, Performance & Upgrades

## Part 06 — Databases, Caching & Data Modeling (book/06-databases-caching/)

- 6.1 Relational Fundamentals & Data Modeling
- 6.2 SQL Mastery: Joins, CTEs, Window Functions & Aggregation
- 6.3 Schema Design, Constraints & Migrations
- 6.4 Indexes: How They Work & How to Choose Them
- 6.5 Query Planning & Performance Tuning
- 6.6 Transactions, Isolation Levels & MVCC
- 6.7 Locking, Concurrency Control & Idempotency
- 6.8 Multi-Tenancy Strategies & Row-Level Security
- 6.9 ORMs, Query Builders & Connection Pooling
- 6.10 Replication, Partitioning & Backups
- 6.11 Caching Patterns & Invalidation
- 6.12 Redis in Depth
- 6.13 NoSQL & Search: Document Stores, Key-Value & Full-Text Search

## Part 07 — API Design & Messaging (book/07-api-design-messaging/)

- 7.1 HTTP Semantics for API Designers
- 7.2 REST Resource Design, Pagination & Filtering
- 7.3 Errors, Versioning, Idempotency & API Evolution
- 7.4 OpenAPI, Contracts & Documentation
- 7.5 GraphQL: Schema Design, Resolvers & Performance
- 7.6 RPC Styles: tRPC & gRPC
- 7.7 Real-Time: Polling, SSE & WebSockets
- 7.8 Webhooks & Third-Party Integrations
- 7.9 Messaging Fundamentals: Queues, Logs & Delivery Guarantees
- 7.10 Event-Driven Architecture: Outbox, Sagas & Event Sourcing
- 7.11 Rate Limiting, Throttling & API Gateways

## Part 08 — Security & Authentication (book/08-security-authentication/)

- 8.1 Threat Modeling & Security Principles
- 8.2 Injection & Input Handling
- 8.3 XSS, CSP & Browser Security
- 8.4 CSRF, CORS, Cookies & the Same-Origin Policy
- 8.5 SSRF, Deserialization & Server-Side Attacks
- 8.6 Password Storage, Sessions & Session Security
- 8.7 Tokens & JWT: Design and Pitfalls
- 8.8 OAuth 2 & OpenID Connect
- 8.9 MFA, Passkeys & WebAuthn
- 8.10 Authorization Models: RBAC, ABAC & ReBAC
- 8.11 Secrets, Cryptography Basics & Data Protection
- 8.12 Supply-Chain Security, Audit Logging & Compliance

## Part 09 — System Design (Backend + Frontend) (book/09-system-design/)

- 9.1 The System Design Method & Interview Framework
- 9.2 Estimation & Capacity Planning
- 9.3 Load Balancing, Reverse Proxies & CDNs
- 9.4 Scaling Data: Replication, Sharding & Consistency
- 9.5 Distributed Systems Fundamentals: CAP, PACELC, Consensus & Clocks
- 9.6 Reliability Patterns: Timeouts, Retries, Circuit Breakers & Bulkheads
- 9.7 Observability: Logs, Metrics, Traces & SLOs
- 9.8 Deployment Strategies & Infrastructure
- 9.9 Frontend Architecture: Rendering Strategies & Performance Budgets
- 9.10 Frontend at Scale: Micro-Frontends, Monorepos & Design Systems
- 9.11 Case Studies: Rate Limiter, Notification System, News Feed & Search
- 9.12 Capstone: Designing Acme Orders at Scale

## Part 10 — Testing & Code Quality (book/10-testing-code-quality/)

- 10.1 Testing Strategy & Philosophy
- 10.2 Unit Testing & Test Doubles
- 10.3 Integration Testing with Real Dependencies
- 10.4 Testing APIs & Contracts
- 10.5 Testing React Components
- 10.6 End-to-End Testing with Playwright
- 10.7 Performance, Load & Security Testing
- 10.8 Code Quality: Linting, Formatting, Types & Code Review
- 10.9 Refactoring, Clean Architecture & Technical Debt
- 10.10 CI/CD, Quality Gates & Release Engineering
