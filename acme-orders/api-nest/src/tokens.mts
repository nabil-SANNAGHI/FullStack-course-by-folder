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
// The order repository the feature uses (Section 5.7.2) and the adapter behind it: the
// first is the unit of work (Section 5.7.8) over the second.
export const ORDER_REPOSITORY = Symbol("ORDER_REPOSITORY");
export const ORDER_ADAPTER = Symbol("ORDER_ADAPTER");
// The job queue and the lock that elects one runner (Sections 5.8.2 and 5.8.6), and the
// folder the nightly export writes to.
export const JOB_QUEUE = Symbol("JOB_QUEUE");
export const JOB_LOCK = Symbol("JOB_LOCK");
export const EXPORT_DIR = Symbol("EXPORT_DIR");
// The clients of the quote and audit services, and how long a quote may take
// (Chapter 5.9).
export const QUOTE_CLIENT = Symbol("QUOTE_CLIENT");
export const AUDIT_CLIENT = Symbol("AUDIT_CLIENT");
export const QUOTE_DEADLINE_MS = Symbol("QUOTE_DEADLINE_MS");
// What readiness says right now (Chapter 5.10): a function that answers with the
// coordinator's snapshot (its state and the reasons it is not ready).
export const READINESS = Symbol("READINESS");
