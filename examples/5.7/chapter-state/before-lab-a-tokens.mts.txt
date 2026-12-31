// file: acme-orders/api-nest/src/tokens.mts
// The injection tokens of the Nest app (Section 5.3.5). A Symbol cannot collide with
// another module's token, and a description names it in a Nest error message.
export const CONFIG = Symbol("CONFIG");
export const LOGGER = Symbol("LOGGER");
export const ORDER_STORE = Symbol("ORDER_STORE");
// A function that returns the order log as a Readable: one NDJSON line per put. The
// owning StoreModule reads the file of DATA_DIR; a borrowed store brings its own
// (Section 5.4.12).
export const EXPORT_LINES = Symbol("EXPORT_LINES");
// How long a handler may run before the timeout interceptor answers 503 (Section 5.5.7).
export const HANDLER_TIMEOUT_MS = Symbol("HANDLER_TIMEOUT_MS");
// The largest request body in bytes, read by the body middleware (Section 5.5.12).
export const BODY_LIMIT = Symbol("BODY_LIMIT");
