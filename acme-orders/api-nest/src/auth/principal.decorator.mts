// file: acme-orders/api-nest/src/auth/principal.decorator.mts
// A parameter decorator (Section 5.5.5): the session the guard put on the request.
// No route of the order feature reads it yet; Chapter 5.6 does.
import { createParamDecorator } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import type { GuardedRequest } from "./bearer.guard.mts";
import type { Session } from "./stub-session.mts";

export const Principal = createParamDecorator(
  (_data: undefined, context: ExecutionContext): Session | undefined =>
    context.switchToHttp().getRequest<GuardedRequest>().principal,
);
