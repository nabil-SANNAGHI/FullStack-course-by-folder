// file: acme-orders/api-nest/src/auth/metadata.mts
// The two marks a route can carry for the guard (Section 5.5.5): @Public() opens it,
// @Roles([...]) limits it. Both are read with the Reflector.
import { SetMetadata } from "@nestjs/common";
import { Reflector } from "@nestjs/core";

export const IS_PUBLIC = "isPublic";
export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IS_PUBLIC, true);
export const Roles = Reflector.createDecorator<readonly string[]>();
