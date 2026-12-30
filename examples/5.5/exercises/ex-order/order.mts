// file: examples/5.5/exercises/ex-order/order.mts
// Exercise: predict the order of the six elements (Sections 5.5.2, 5.5.7, 5.5.8).
import {
  BadRequestException, Catch, Controller, Get, Injectable, Query, UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import type {
  ArgumentMetadata, ArgumentsHost, CallHandler, CanActivate, ExceptionFilter,
  ExecutionContext, NestInterceptor, PipeTransform,
} from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { tap } from "rxjs";

export const calls: string[] = [];
const note = (name: string): void => {
  calls.push(name);
};

// Given: the elements. G2 refuses a request that has an `x-deny` header; P refuses
// `?n=bad`; F answers whatever it catches. Each one notes its name when it runs.
@Injectable() class G1 implements CanActivate {
  canActivate(): boolean {
    note("G1");
    return true;
  }
}
@Injectable() class G2 implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    note("G2");
    return !("x-deny" in context.switchToHttp().getRequest<{ headers: object }>()
      .headers);
  }
}
const watch = (name: string) => (_context: ExecutionContext, next: CallHandler) => {
  note(`${name}:in`);
  return next.handle().pipe(tap({
    next: () => note(`${name}:out`),
    error: () => note(`${name}:error`),
  }));
};
@Injectable() class I1 implements NestInterceptor {
  intercept = watch("I1");
}
@Injectable() class I2 implements NestInterceptor {
  intercept = watch("I2");
}
@Injectable() class P implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    note(`P:${metadata.type}`);
    if (value === "bad") throw new BadRequestException();
    return value;
  }
}
@Catch() class F implements ExceptionFilter {
  catch(_error: unknown, host: ArgumentsHost): void {
    note("F");
    host.switchToHttp().getResponse<{ status(c: number): { json(b: object): void } }>()
      .status(400).json({ by: "F" });
  }
}

// Given: the binding list. G1, I1, P and F are global; G2 is on the controller and I2
// on the method.
export const bindings = [
  { provide: APP_GUARD, useClass: G1 },
  { provide: APP_INTERCEPTOR, useClass: I1 },
  { provide: APP_PIPE, useClass: P },
  { provide: APP_FILTER, useClass: F },
];

@UseGuards(G2)
@Controller("order")
export class Ordered {
  @UseInterceptors(I2) @Get() run(@Query("n") n: string): unknown {
    note("handler");
    return { n };
  }
}

// 1. Predict `calls` (the names, in order) for each request, then run the check.
//    GET /order?n=1            (everything passes)
export const predictedOk: string[] = [];
//    GET /order?n=1 with the header x-deny: 1   (G2 returns false)
export const predictedRefused: string[] = [];
//    GET /order?n=bad          (the pipe throws)
export const predictedBadPipe: string[] = [];
