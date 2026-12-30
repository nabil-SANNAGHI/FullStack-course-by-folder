// file: examples/5.3/solutions/ex-tokens/tokens.mts
// Solution of examples/5.3/exercises/ex-tokens/tokens.mts.
import { Inject, Injectable, Module } from "@nestjs/common";
import { MAILER, mailer } from "../../exercises/ex-tokens/given.mts";
import type { Mailer } from "../../exercises/ex-tokens/given.mts";

export const prediction = {
  paramtypes: { ByClass: "Clock", ByInterface: "Object", Bare: "none" },
  failsToBoot: ["InterfaceApp"],
};

@Injectable()
export class Notifier {
  readonly mailer: Mailer;
  constructor(@Inject(MAILER) mailer: Mailer) {
    this.mailer = mailer;
  }
}

@Module({ providers: [{ provide: MAILER, useValue: mailer }, Notifier] })
export class FixedApp {}
