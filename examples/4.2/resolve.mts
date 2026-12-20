// file: examples/4.2/resolve.mts (lookup uses the hosts file, resolve4 asks a server)
import { lookup, resolve4 } from "node:dns";

lookup("localhost", (error, address) => console.log("lookup:", error?.code ?? address));
resolve4("localhost", (error) => console.log("resolve4:", error?.code ?? "found"));
