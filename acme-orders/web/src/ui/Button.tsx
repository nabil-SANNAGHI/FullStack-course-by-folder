// file: acme-orders/web/src/ui/Button.tsx
// Acme's button primitive (Section 2.11.7): a real <button>, a typed variant, safe
// defaults, and every other button prop (onClick, disabled, aria-*, ref) passed through.
import type { ComponentProps } from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "danger";
type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant };

export function Button(props: ButtonProps) {
  // type="button" unless asked: a button inside a form must not submit it by accident.
  const { variant = "secondary", type = "button", className, ...rest } = props;
  // `className` is an escape hatch for layout (margins), added after the system's own.
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(" ");
  return <button {...rest} type={type} className={classes} />;
}
