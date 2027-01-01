// file: examples/5.9/first-service.mts
// The first service (Section 5.9.2): the pricer of quote-cut.mts behind a TCP
// transport. The server listens on port 0 and the real port is read back; the program
// prints no port. It shows the round trip, the bytes on the socket, what the JSON wire
// keeps and loses, and a BigInt that the wire cannot carry.
import "reflect-metadata";
import * as net from "node:net";
import { Controller, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  ClientProxyFactory, MessagePattern, Payload, Transport,
} from "@nestjs/microservices";
import type { MicroserviceOptions } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { price } from "./quote-cut.mts";
import type { Line, Quote } from "./quote-cut.mts";

const show = (label: string, value: unknown): void => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  console.log(`${label.padEnd(24)} ${text}`);
};

// An ordinary controller: a method plus the pattern it answers.
@Controller()
class QuoteHandler {
  @MessagePattern("quote")
  quote(@Payload() body: { lines: Line[] }): Quote {
    return price(body.lines);
  }

  @MessagePattern("types")
  types() {
    const map = new Map([["a", 1]]);
    return { at: new Date(0), map, none: undefined, nan: Number.NaN };
  }

  @MessagePattern("big")
  big() {
    return { big: 1n };
  }

  @MessagePattern("big.fixed")
  bigFixed() {
    return { big: String(1n) };
  }
}

@Module({ controllers: [QuoteHandler] })
class ServiceModule {}

const app = await NestFactory.createMicroservice<MicroserviceOptions>(ServiceModule, {
  transport: Transport.TCP,
  options: { host: "127.0.0.1", port: 0 },
  logger: false,
  abortOnError: false,
});
await app.listen();
const port = (app.unwrap<net.Server>().address() as net.AddressInfo).port;
const client = ClientProxyFactory.create({
  transport: Transport.TCP,
  options: { host: "127.0.0.1", port },
});
await client.connect();
try {
  const lines: Line[] = [{ sku: "A-1", quantity: 2, unitPriceMinor: 1000 }];
  show("quote, in process", price(lines));
  show("quote, over TCP", await firstValueFrom(client.send("quote", { lines })));

  // the bytes: a length, "#", then the JSON of the packet
  const raw = await new Promise<string>((resolve) => {
    const socket = net.connect(port, "127.0.0.1", () => {
      const body = JSON.stringify({ pattern: "quote", data: { lines }, id: "r1" });
      socket.write(`${body.length}#${body}`);
    });
    socket.once("data", (chunk) => { resolve(chunk.toString()); socket.destroy(); });
  });
  console.log(`raw: ${raw}`);

  const back = await firstValueFrom(client.send("types", {}));
  show("types, back", back);
  show("typeof at", typeof (back as { at: unknown }).at);
  try {
    JSON.stringify({ big: 1n });
  } catch (error) {
    show("JSON.stringify says", (error as Error).message);
  }
  try {
    await firstValueFrom(client.send("big", {}));
  } catch (error) {
    show("big, caller hears", error as object);
  }
  show("big.fixed", await firstValueFrom(client.send("big.fixed", {})));
} finally {
  client.close();
  await app.close();
}
