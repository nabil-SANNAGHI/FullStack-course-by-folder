// file: examples/3.6/actions-app/app/authz/store.ts
// A stand-in for a database and a session store: two tenants, two users.
export type Order = {
  id: string;
  tenant: string;
  owner: string;
  status: "open" | "cancelled";
};

export const orders: Order[] = [
  { id: "o-1", tenant: "acme", owner: "ada", status: "open" },
  { id: "o-2", tenant: "globex", owner: "bob", status: "open" },
  { id: "o-3", tenant: "acme", owner: "cy", status: "open" },
];

export type Session = { user: string; tenant: string };

// Fixed tokens keep the probe repeatable. A real token is random (Section 8.6).
export const sessions = new Map<string, Session>([
  ["tok-ada", { user: "ada", tenant: "acme" }],
  ["tok-bob", { user: "bob", tenant: "globex" }],
]);
