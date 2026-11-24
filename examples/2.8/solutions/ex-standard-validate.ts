// file: examples/2.8/solutions/ex-standard-validate.ts
// Accepts any Standard Schema (Zod, another library, or a hand-written object).
import type { StandardSchemaV1 } from "../standard-schema.ts";

export type FormResult<T> =
  | { ok: true; data: T }
  | { ok: false; fieldErrors: Record<string, string[]>; formErrors: string[] };

export async function validateForm<T>(
  schema: StandardSchemaV1<unknown, T>,
  formData: FormData,
): Promise<FormResult<T>> {
  // validate returns a result or a promise of one; await covers both.
  const result = await schema["~standard"].validate(Object.fromEntries(formData));
  if (result.issues === undefined) return { ok: true, data: result.value };
  const fieldErrors: Record<string, string[]> = {};
  const formErrors: string[] = [];
  for (const issue of result.issues) {
    const first = issue.path?.[0]; // a key, or a { key } segment
    const key = typeof first === "object" ? first.key : first;
    if (key === undefined) formErrors.push(issue.message); // about the whole form
    else (fieldErrors[String(key)] ??= []).push(issue.message);
  }
  return { ok: false, fieldErrors, formErrors };
}
