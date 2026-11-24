// file: examples/2.8/standard-schema.ts
// The consumer side of the Standard Schema V1 interface, copied from the spec
// (https://standardschema.dev/, @standard-schema/spec 1.1.0), which allows copying.
// Plain types instead of the spec's namespace, for erasableSyntaxOnly.
export interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly "~standard": StandardProps<Input, Output>;
}
export interface StandardProps<Input = unknown, Output = Input> {
  readonly version: 1;
  readonly vendor: string; // "zod" for Zod
  readonly validate: (value: unknown, options?: StandardOptions | undefined) =>
    StandardResult<Output> | Promise<StandardResult<Output>>;
  readonly types?: StandardTypes<Input, Output> | undefined; // for inference only
}
export interface StandardOptions {
  readonly libraryOptions?: Record<string, unknown> | undefined;
}
export interface StandardTypes<Input = unknown, Output = Input> {
  readonly input: Input;
  readonly output: Output;
}
export type StandardResult<Output> = StandardSuccess<Output> | StandardFailure;
export interface StandardSuccess<Output> {
  readonly value: Output;
  readonly issues?: undefined; // no issues means success
}
export interface StandardFailure {
  readonly issues: ReadonlyArray<StandardIssue>;
}
export interface StandardIssue {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | StandardPathSegment> | undefined;
}
export interface StandardPathSegment {
  readonly key: PropertyKey;
}
