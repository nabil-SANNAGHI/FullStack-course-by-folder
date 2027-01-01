// file: examples/5.3/exercises/ex-tokens/given.mts
// Given, do not edit: three consumers and the three apps that host them.
import { Injectable, Module } from "@nestjs/common";

export interface Mailer {
  send(to: string): string;
}
export const MAILER = Symbol("MAILER");
export const mailer: Mailer = { send: (to) => `sent to ${to}` };

@Injectable()
export class Clock {}

@Injectable()
export class ByClass {
  readonly clock: Clock;
  constructor(clock: Clock) {
    this.clock = clock;
  }
}

@Injectable()
export class ByInterface {
  readonly mailer: Mailer;
  constructor(mailer: Mailer) {
    this.mailer = mailer;
  }
}

export class Bare {
  readonly clock: Clock;
  constructor(clock: Clock) {
    this.clock = clock;
  }
}

@Module({ providers: [Clock, ByClass] })
export class ClassApp {}

@Module({ providers: [{ provide: MAILER, useValue: mailer }, ByInterface] })
export class InterfaceApp {}

@Module({ providers: [Clock, Bare] })
export class BareApp {}
