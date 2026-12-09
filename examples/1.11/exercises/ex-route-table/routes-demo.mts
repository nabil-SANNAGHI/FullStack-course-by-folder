// file: examples/1.11/exercises/ex-route-table/routes-demo.mts
import { defineRoutes, menu } from "./routes.mts";

const routes = defineRoutes({ home: "/", orders: "/orders", admin: "/admin" });

console.log(routes.home, routes.orders);
// The compiler accepts any name, so this typo is found only when the page is missing.
console.log(routes.ordrs);
// "hme" is not in the list, and the compiler does not mind.
console.log(menu(["home", "orders"], "hme"));
