// Server / Client boundary decision procedure.
// 1. State, effects, refs or event handlers? -> "use client" in that leaf file.
// 2. Props to a Client Component -> keep them serializable (Date, Map, Set allowed).
// 3. Client shell around server content -> pass it as children, never import it.
// 4. Request-time data -> await cookies()/headers() in a Server Component, pass strings.
// 5. Boundary error -> move the smallest thing; never mark the page "use client".
export const boundaryRules = [
  "server-by-default",
  "use-client-is-transitive",
  "props-are-serialized",
  "children-bridge",
  "request-reads-are-dynamic",
] as const;
