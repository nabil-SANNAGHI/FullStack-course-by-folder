// file: acme-orders/web/src/checkout/validate.ts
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

export type FieldErrors = Record<string, string[]>;
export type FormResult<T> =
  | { ok: true; data: T }
  | { ok: false; fieldErrors: FieldErrors; formErrors: string[] };

// Validates a form's fields with any Standard Schema: Zod or another implementer.
export async function validateForm<T>(
  schema: StandardSchemaV1<unknown, T>,
  formData: FormData,
): Promise<FormResult<T>> {
  // validate may return a promise (async rules), so always await it.
  const result = await schema["~standard"].validate(Object.fromEntries(formData));
  if (result.issues === undefined) return { ok: true, data: result.value };

  const fieldErrors: FieldErrors = {};
  const formErrors: string[] = [];
  for (const issue of result.issues) {
    const first = issue.path?.[0]; // a key, or a { key } segment
    const key = typeof first === "object" ? first.key : first;
    if (key === undefined) formErrors.push(issue.message); // about the whole form
    else (fieldErrors[String(key)] ??= []).push(issue.message);
  }
  return { ok: false, fieldErrors, formErrors };
}
