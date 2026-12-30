// file: examples/5.3/clinic-clock.mts
import { Injectable } from "@nestjs/common";

@Injectable()
export class Clock {
  now(): number {
    return 1;
  }
}
