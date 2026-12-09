// file: examples/1.11/solutions/ex-event-names.mts
export type EventName<Entity extends string, Action extends string> =
  `${Entity}.${Action}`;

export type Handlers<Actions extends string> = {
  [A in Actions as `on${Capitalize<A>}`]: () => void;
};

export type Namespace<N extends string> = N extends `${infer Head}.${string}`
  ? Head
  : N;
