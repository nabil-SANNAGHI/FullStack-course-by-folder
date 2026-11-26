// file: acme-orders/web/src/ui/Field.tsx
// Acme's form-field primitive (Sections 2.11.3 and 2.11.7): a visible label, an optional
// hint and error, and the ids that tie them to the control, decided in one place.
import { useId } from "react";
import type { ReactNode } from "react";
import styles from "./Field.module.css";

// What the control must spread onto itself: Field owns these attributes.
export type ControlProps = {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
};

type FieldProps = {
  label: string;
  hint?: string | undefined; // instructions, shown before the user types
  error?: string | undefined; // the message after a failed submit; absent when valid
  children: (control: ControlProps) => ReactNode; // a render prop (Section 2.5.6)
};

export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId(); // unique per Field, so two Fields never share an id
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  // Hint first, then error: assistive technology reads the description in this order.
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ");
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      {hint && <p className={styles.hint} id={hintId}>{hint}</p>}
      {children({
        id,
        "aria-describedby": describedBy === "" ? undefined : describedBy,
        "aria-invalid": error ? true : undefined, // only after a failed check
      })}
      {error && <p className={styles.error} id={errorId}>{error}</p>}
    </div>
  );
}
