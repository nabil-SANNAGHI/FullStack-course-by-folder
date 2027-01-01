// file: acme-orders/api-nest/src/tokens.mts
// The injection tokens of the Nest app (Section 5.3.5). A Symbol cannot collide with
// another module's token, and a description names it in a Nest error message.
export const CONFIG = Symbol("CONFIG");
export const LOGGER = Symbol("LOGGER");
export const ORDER_STORE = Symbol("ORDER_STORE");
