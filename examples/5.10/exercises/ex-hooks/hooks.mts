// file: examples/5.10/exercises/ex-hooks/hooks.mts
// Exercise: the shutdown hooks (Section 5.10.4). Edit both functions until
// `node examples/5.10/exercises/ex-hooks/check-hooks.mts` passes.
export type Trigger = "SIGTERM" | "SIGINT" | "close";

// TODO: the lines a shutdown prints, in order: `onModuleDestroy`, then
// `beforeApplicationShutdown <signal>`, then `onApplicationShutdown <signal>`. A
// `close` has no signal name: the word is `undefined`. A request in flight prints
// `handler finishing` between the last two hooks.
export function hookLines(trigger: Trigger, inFlight: boolean): string[] {
  void trigger;
  void inFlight;
  return [];
}

export interface Owners {
  hooks: boolean; // `enableShutdownHooks` is on
  coordinator: boolean; // a coordinator installs its own signal listeners
}

// TODO: the SIGTERM listeners each owner adds (one each). More than one owner is a race
// for the process's ending.
export function signalOwners(owners: Owners): { listeners: number; race: boolean } {
  void owners;
  return { listeners: 0, race: false };
}
