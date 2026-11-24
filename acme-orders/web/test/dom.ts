// file: acme-orders/web/test/dom.ts
// Test-environment setup. render.tsx imports it first, because react-dom checks for a
// DOM once, when it is loaded (Section 2.3.2): the DOM must exist before that import.
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { registerHooks } from "node:module";
import { after } from "node:test";

// Node cannot load .css files; Vite handles them in the app. In tests, a CSS import
// (OrderDetails.tsx, Section 2.7.8) loads as an empty module.
registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
    return nextLoad(url, context);
  },
});

// A browser-like DOM for this test file; node --test runs each file in its own process.
GlobalRegistrator.register();
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
after(() => GlobalRegistrator.unregister());
