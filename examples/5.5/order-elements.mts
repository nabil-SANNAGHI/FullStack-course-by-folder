// file: examples/5.5/order-elements.mts
// One recording element of each kind, used by order.mts. Each calls trace(name) when
// it runs. The guard, interceptor and filter bodies are taught in Sections 5.5.4, 5.5.7
// and 5.5.9; here they only record.
import { Catch, HttpException } from "@nestjs/common";
import type {
  ArgumentMetadata, ArgumentsHost, CallHandler, CanActivate, ExceptionFilter,
  ExecutionContext, NestInterceptor, PipeTransform,
} from "@nestjs/common";
import { tap } from "rxjs";
import { trace } from "./record.mts";

export function guard(name: string, denyHeader?: string): CanActivate {
  return {
    canActivate(context: ExecutionContext): boolean {
      trace(name);
      const headers = context.switchToHttp().getRequest<{ headers: object }>().headers;
      return denyHeader === undefined || !(denyHeader in headers);
    },
  };
}

export function interceptor(name: string): NestInterceptor {
  return {
    intercept(_context: ExecutionContext, next: CallHandler) {
      trace(`${name}:in`);
      return next.handle().pipe(tap({
        next: () => trace(`${name}:out`),
        error: () => trace(`${name}:error`),
      }));
    },
  };
}

export function pipe(name: string): PipeTransform {
  return {
    transform(value: unknown, metadata: ArgumentMetadata): unknown {
      trace(`${name}:${metadata.type}`);
      return value;
    },
  };
}

export function filter(name: string): ExceptionFilter {
  class Recording implements ExceptionFilter {
    catch(error: unknown, host: ArgumentsHost): void {
      trace(name);
      const status = error instanceof HttpException ? error.getStatus() : 500;
      host.switchToHttp().getResponse<{
        status(code: number): { json(body: unknown): void };
      }>().status(status).json({ by: name });
    }
  }
  Catch()(Recording);
  return new Recording();
}
