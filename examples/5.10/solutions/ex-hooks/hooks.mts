// file: examples/5.10/solutions/ex-hooks/hooks.mts
// Solution of examples/5.10/exercises/ex-hooks/hooks.mts: the order of Nest's shutdown
// hooks and the number of signal owners (Section 5.10.4).
export type Trigger = "SIGTERM" | "SIGINT" | "close";

export function hookLines(trigger: Trigger, inFlight: boolean): string[] {
  const signal = trigger === "close" ? "undefined" : trigger;
  return [
    "onModuleDestroy",
    `beforeApplicationShutdown ${signal}`,
    ...(inFlight ? ["handler finishing"] : []),
    `onApplicationShutdown ${signal}`,
  ];
}

export interface Owners {
  hooks: boolean;
  coordinator: boolean;
}

export function signalOwners(owners: Owners): { listeners: number; race: boolean } {
  const listeners = (owners.hooks ? 1 : 0) + (owners.coordinator ? 1 : 0);
  return { listeners, race: listeners > 1 };
}
