// file: acme-orders/web/test/dom.ts
// Test-environment setup. render.tsx imports it first, because react-dom checks for a
// DOM once, when it is loaded (Section 2.3.2): the DOM must exist before that import.
// CSS imports are handled by css-modules.mts, which the test scripts load with
// `--import` (Section 2.11.8): a hook registered here would be too late.
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { after } from "node:test";

// A browser-like DOM for this test file; node --test runs each file in its own process.
GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
after(() => GlobalRegistrator.unregister());
