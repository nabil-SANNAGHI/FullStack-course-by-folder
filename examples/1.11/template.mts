// file: examples/1.11/template.mts
// revealType() does nothing at run time; tools/reveal.mts prints the type it is given.
function revealType<T>(): void {}

type Status = "draft" | "placed" | "shipped";
type OrderState = { status: Status; id: string };

// A union inside the blanks multiplies: 3 x 2 = 6 members.
type Six = `${Status}-${"a" | "b"}`;
// The intrinsic string types change the case of every member.
type Shout = Uppercase<Status>;
type Title = Capitalize<Status>;
// infer on text: H is what comes before the first dot, R is the rest.
type Namespace<Name extends string> = Name extends `${infer H}.${string}` ? H : never;
type Split<S extends string> = S extends `${infer H}.${infer R}` ? [H, ...Split<R>] : [S];
// Key remapping with a template: one getter name per property.
type Getters<T> = {
  [K in keyof T & string as `get${Capitalize<K>}`]: () => T[K];
};
// One event name per state, each carrying that state.
type EventMap = { [S in OrderState as `order.${S["status"]}`]: S };
type EventName = keyof EventMap;

revealType<Six>();
revealType<Shout>();
revealType<Title>();
revealType<Namespace<"order.placed">>();
revealType<Split<"a.b.c">>();
revealType<Getters<{ id: string; n: number }>>();
revealType<EventName>();

// `${number}` is the text of any number.
const good: `${number}` = "12.5";
// @ts-expect-error "abc" is not the text of a number
const bad: `${number}` = "abc";

// A name built from a Status is one of the event names, so it type-checks.
function nameOf(state: OrderState): EventName {
  return `order.${state.status}`;
}
console.log(nameOf({ status: "shipped", id: "A-1" }), good, bad);
