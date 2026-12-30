// file: acme-orders/api-nest/src/pipeline/method-not-allowed.mts
// Nest answers a known path with an unknown method as a 404 (Section 5.4.2), so a route
// that wants the contract's 405 throws this from a fallback. The filter reads `allow`.
import { MethodNotAllowedException } from "@nestjs/common";

export class MethodNotAllowed extends MethodNotAllowedException {
  readonly allow: string;

  constructor(allow: string) {
    super({ error: { code: "METHOD_NOT_ALLOWED" } });
    this.allow = allow;
  }
}
