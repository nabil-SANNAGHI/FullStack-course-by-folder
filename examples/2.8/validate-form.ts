// file: examples/2.8/validate-form.ts
// Validates a form's fields with any Standard Schema: Zod or another implementer.
import type { StandardSchemaV1 } from "./standard-schema.ts";

export type FieldErrors = Record<string, string[]>;
export type FormResult<T> =
  | { ok: true; data: T }
  | { ok: false; fieldErrors: FieldErrors; formErrors: string[] };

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
