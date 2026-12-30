// file: examples/5.3/cycle-fixes.mts
import { forwardRef, Inject, Injectable, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

interface OrdersApi {
  count(): number;
}
interface InvoicesApi {
  total(): number;
}

function wrap(text: string, width: number): string {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line !== "" && line.length + word.length + 1 > width) {
      lines.push(line);
      line = "  " + word;
    } else {
      line = line === "" ? word : `${line} ${word}`;
    }
  }
  return [...lines, line].join("\n");
}

async function boot(label: string, root: new () => unknown): Promise<void> {
  try {
    const app = await NestFactory.create(root, { logger: false, abortOnError: false });
    console.log(`${label}: boots`);
    await app.close();
  } catch (error) {
    const first = (error as Error).message.split(". Note")[0] ?? "";
    console.log(wrap(`${label}: ${first}`, 84));
  }
}

@Injectable()
class Orders implements OrdersApi {
  readonly invoices: InvoicesApi;
  constructor(@Inject("INVOICES") invoices: InvoicesApi) {
    this.invoices = invoices;
  }
  count(): number {
    return 3;
  }
}
@Injectable()
class Invoices implements InvoicesApi {
  readonly orders: OrdersApi;
  constructor(@Inject("ORDERS") orders: OrdersApi) {
    this.orders = orders;
  }
  total(): number {
    return this.orders.count() * 10;
  }
}
@Module({
  providers: [
    { provide: "ORDERS", useClass: Orders },
    { provide: "INVOICES", useClass: Invoices },
  ],
})
class TokenCycle {}
await boot("token cycle", TokenCycle);

@Injectable()
class OrdersF implements OrdersApi {
  readonly invoices: InvoicesApi;
  constructor(@Inject(forwardRef(() => InvoicesF)) invoices: InvoicesApi) {
    this.invoices = invoices;
  }
  count(): number {
    return 3;
  }
}
@Injectable()
class InvoicesF implements InvoicesApi {
  readonly orders: OrdersApi;
  constructor(@Inject(forwardRef(() => OrdersF)) orders: OrdersApi) {
    this.orders = orders;
  }
  total(): number {
    return this.orders.count() * 10;
  }
}
@Module({ providers: [OrdersF, InvoicesF] })
class Forward {}
await boot("forwardRef, interface-typed", Forward);

@Injectable()
class Rates {
  perItem(): number {
    return 10;
  }
}
@Injectable()
class OrdersX {
  readonly rates: Rates;
  constructor(rates: Rates) {
    this.rates = rates;
  }
}
@Injectable()
class InvoicesX {
  readonly rates: Rates;
  constructor(rates: Rates) {
    this.rates = rates;
  }
}
@Module({ providers: [Rates, OrdersX, InvoicesX] })
class Extracted {}
await boot("third provider", Extracted);
