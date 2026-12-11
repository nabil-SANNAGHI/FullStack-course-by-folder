// file: examples/3.6/solutions/ex-validate.mts
import * as z from "zod";

export interface SignupValues {
  email: string;
  plan: string;
}

export interface SignupErrors {
  email?: string[];
  plan?: string[];
}

export type SignupState =
  | { status: "idle" }
  | { status: "invalid"; values: SignupValues; errors: SignupErrors }
  | { status: "saved"; email: string };

export const initialSignupState: SignupState = { status: "idle" };

const signupSchema = z.object({
  email: z.string().trim().pipe(z.email("Enter an e-mail address.")),
  plan: z.enum(["free", "team"], "Choose free or team."),
});

// `_previous` is the form's last state; it arrives from the browser, so it is ignored.
export async function signupAction(
  _previous: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const values = {
    email: String(formData.get("email") ?? ""),
    plan: String(formData.get("plan") ?? ""),
  };
  const parsed = signupSchema.safeParse(values);
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors;
    return { status: "invalid", values, errors };
  }
  return { status: "saved", email: parsed.data.email };
}
