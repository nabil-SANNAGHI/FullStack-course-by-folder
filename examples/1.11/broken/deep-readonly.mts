// file: examples/1.11/broken/deep-readonly.mts
type DeepReadonly<T> = { readonly [K in keyof T]: DeepReadonly<T[K]> };

const created: DeepReadonly<Date> = new Date();
export const time = created.getTime();
