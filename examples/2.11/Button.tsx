// file: examples/2.11/Button.tsx
// A design-system primitive: a real <button>, a typed variant, safe defaults, and every
// other button prop (onClick, disabled, aria-*, and in React 19 `ref`) passed through.
import type { ComponentProps } from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "danger";
type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant };

export function Button(props: ButtonProps) {
  const { variant = "secondary", type = "button", className, ...rest } = props;
  // `className` is an escape hatch for layout (margins), added after the system's own.
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(" ");
  return <button {...rest} type={type} className={classes} />;
}
