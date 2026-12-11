// file: examples/3.6/exercises/ex-validate.mts
// Starter for the exercise "Guided: validate the sign-up" (Section 3.6.13).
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

// Bug: saves whatever the browser sent.
export async function signupAction(
  _previous: SignupState,
  formData: FormData,
): Promise<SignupState> {
  return { status: "saved", email: String(formData.get("email") ?? "") };
}
