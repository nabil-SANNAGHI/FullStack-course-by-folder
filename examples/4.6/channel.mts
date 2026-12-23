// file: examples/4.6/channel.mts
// diagnostics_channel: a named channel, a subscriber, and a subscriber that throws.
import { channel, hasSubscribers, subscribe } from "node:diagnostics_channel";

const orders = channel("acme:order");
console.log("subscribers before:", orders.hasSubscribers);
console.log("publish with nobody:", orders.publish({ id: 1 }));

subscribe("acme:order", (message, name) => console.log("got", message, "on", name));
console.log("subscribers after:", orders.hasSubscribers);
orders.publish({ id: 2 });

process.on("uncaughtException", (error) => console.log("uncaught:", error.message));
subscribe("acme:fail", () => {
  throw new Error("subscriber failed");
});
console.log("publish returned:", channel("acme:fail").publish({}));
const builtIn = "http.server.request.start";
subscribe(builtIn, () => undefined);
console.log("built-in channel has a subscriber:", hasSubscribers(builtIn));
