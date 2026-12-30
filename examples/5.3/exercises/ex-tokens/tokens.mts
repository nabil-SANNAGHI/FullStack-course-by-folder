// file: examples/5.3/exercises/ex-tokens/tokens.mts
// Exercise: predict, then fix with a token (Sections 5.3.3 and 5.3.5).
// Check: node scripts/run-nest-example.mjs examples/5.3/exercises/ex-tokens/check-tokens.mts
import { Module } from "@nestjs/common";
import { MAILER, mailer } from "./given.mts";
import type { Mailer } from "./given.mts";

// 1. Predict, then run the check. paramtypes: the name `design:paramtypes` lists for
//    the first constructor parameter of each class ("none" when there is no metadata).
//    failsToBoot: the names of the apps in given.mts whose boot throws.
export const prediction = {
  paramtypes: { ByClass: "?", ByInterface: "?", Bare: "?" },
  failsToBoot: ["?"],
};

// 2. Fix Notifier (it is ByInterface again) so that FixedApp boots and
//    `send("ana")` answers "sent to ana".
export class Notifier {
  readonly mailer: Mailer;
  constructor(mailer: Mailer) {
    this.mailer = mailer;
  }
}

@Module({ providers: [{ provide: MAILER, useValue: mailer }, Notifier] })
export class FixedApp {}
