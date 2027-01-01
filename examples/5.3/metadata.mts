// file: examples/5.3/metadata.mts
import "reflect-metadata";

interface Mailer {
  send(to: string): string;
}

class Clock {
  now(): number {
    return 0;
  }
}

function marked(target: object): void {
  Reflect.defineMetadata("marked", true, target);
}

@marked
class Billing {
  readonly clock: Clock;

  constructor(clock: Clock) {
    this.clock = clock;
  }
}

@marked
class Notifier {
  readonly mailer: Mailer;

  constructor(mailer: Mailer) {
    this.mailer = mailer;
  }
}

class Plain {
  readonly clock: Clock;

  constructor(clock: Clock) {
    this.clock = clock;
  }
}

function show(label: string, target: object): void {
  const types = Reflect.getMetadata("design:paramtypes", target) as
    | { name: string }[]
    | undefined;
  const names = types?.map((type) => type.name);
  console.log(label, names === undefined ? "undefined" : JSON.stringify(names));
}

console.log("marked Billing:", Reflect.getMetadata("marked", Billing));
show("Billing", Billing);
show("Notifier", Notifier);
show("Plain", Plain);
