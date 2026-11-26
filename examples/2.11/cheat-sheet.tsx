// file: examples/2.11/cheat-sheet.tsx
// Chapter 2.11 in one file. The CSS Modules hook must be registered before the graph:
//   node --import tsx --import ./examples/2.11/css-modules-hook.mts \
//     examples/2.11/cheat-sheet.tsx
import { cleanup } from "./dom.ts"; // happy-dom first: react-dom checks for a DOM once
import "./tokens.css"; // global tokens, imported once; an empty module under the hook
import { act, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { accessibilityTree, checkIdRefs, describe, describeField } from "./a11y.ts";
import { getByRole } from "./a11y.ts";
import { Button } from "./Button.tsx";
import { ConfirmDialog } from "./confirm-dialog.tsx";
import { contrastRatio } from "./contrast.ts";

// 1. Native element first: <button>, <a href>, <label>, <dialog> bring role, focus and
//    keys. ARIA (role, aria-*) changes only the accessibility tree: no Tab stop, no
//    Enter or Space, no click. Primitives own semantics once: Button renders a real
//    <button>, defaults type to "button" (HTML's default submits) and passes ref on.
// 2. Every control has an accessible name: a visible <label> (htmlFor or wrapping),
//    aria-labelledby, or aria-label for an icon button. Never placeholder or title
//    alone; the name must contain the visible text (WCAG 2.5.3).
// 3. Errors: text on screen, aria-invalid after validation, the error's id in
//    aria-describedby. One useId() per instance, suffixes for related ids; never
//    hard-code ids, never print or parse them. A live region (role="status" polite,
//    role="alert" assertive) is rendered empty first; only its text changes.
type Control = { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean };
type FieldProps = {
  label: string;
  hint?: string;
  error?: string | undefined;
  children: (control: Control) => ReactNode; // render prop: the ids stay in Field
};
function Field({ label, hint, error, children }: FieldProps) {
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean);
  const control: Control = { id };
  if (describedBy.length > 0) control["aria-describedby"] = describedBy.join(" ");
  if (error) control["aria-invalid"] = true;
  return (
    <p>
      <label htmlFor={id}>{label}</label>
      {children(control)}
      {error && <span id={`${id}-error`}>{error}</span>}
      {hint && <span id={`${id}-hint`}>{hint}</span>}
    </p>
  );
}

// 4. Focus moves on purpose: a removed row's neighbour (else a heading with
//    tabIndex -1), the first invalid field after a failed submit. flushSync commits
//    first, then focus(). tabIndex only 0 or -1. Composite widgets (tabs): one Tab
//    stop, arrows inside (roving tabindex). Focus stays visible: Button.module.css
//    draws a :focus-visible ring of 3:1 or more; never `outline: none` alone.
// 5. Dialogs: <dialog> + showModal() (top layer, inert page, Escape fires cancel then
//    close), named by aria-labelledby, initial focus by ref after showModal(), onClose
//    syncs the parent's state, focus returns to the opener or a fallback. No effect
//    cleanup that calls close(): Strict Mode would fire a stray close.
function Cart() {
  const [lines, setLines] = useState(["Widget", "Mug"]);
  const [couponError, setCouponError] = useState<string | undefined>();
  const [status, setStatus] = useState("");
  const [confirming, setConfirming] = useState(false);
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const coupon = useRef<HTMLInputElement>(null);
  const keep = useRef<HTMLButtonElement>(null);

  function remove(index: number) {
    flushSync(() => {
      setLines(lines.filter((_, i) => i !== index));
      setStatus(`${lines[index]} removed.`);
    });
    const buttons = list.current?.querySelectorAll("button") ?? [];
    (buttons[Math.min(index, buttons.length - 1)] ?? heading.current)?.focus();
  }
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("coupon")).trim();
    const error = /^ACME-\d{2}$/.test(code) ? undefined : "Use the form ACME-10.";
    flushSync(() => setCouponError(error));
    if (error) coupon.current?.focus();
  }
  function clear() {
    setLines([]);
    setStatus("Cart cleared.");
    setConfirming(false);
  }

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} ref={heading} tabIndex={-1}>Cart</h2>
      <ul ref={list}>
        {lines.map((line, index) => (
          <li key={line}>
            {line} <Button onClick={() => remove(index)}>Remove {line}</Button>
          </li>
        ))}
      </ul>
      <form aria-label="Coupon" noValidate onSubmit={apply}>
        <Field label="Coupon code" hint="Like ACME-10." error={couponError}>
          {(control) => <input {...control} ref={coupon} name="coupon" />}
        </Field>
        <Button type="submit" variant="primary">Apply</Button>
      </form>
      <p role="status">{status}</p>
      <Button variant="danger" onClick={() => setConfirming(true)}>Clear cart</Button>
      <ConfirmDialog
        open={confirming}
        title="Clear the cart?"
        onClose={() => setConfirming(false)}
        initialFocusRef={keep}
      >
        <Button ref={keep} onClick={() => setConfirming(false)}>Keep items</Button>
        <Button variant="danger" onClick={clear}>Yes, clear cart</Button>
      </ConfirmDialog>
    </section>
  );
}

// 6. CSS Modules: a *.module.css file's classes are scoped per file; use styles.name
//    and treat scoped names as opaque. Element selectors and :global(...) stay global.
//    Node needs the load hook through --import: the static graph loads before any
//    module runs. Tests query by role and name, never by class.
// 7. Tokens: raw values, then semantic tokens (--color-text) that components use and
//    themes override. Check every semantic pair in CI, unrounded: 4.5:1 for text,
//    3:1 for focus rings (node examples/2.11/check-tokens.mts).
const container = document.body.appendChild(document.createElement("div"));
const root = createRoot(container);
const button = (name: string) => getByRole(container, "button", { name }) as HTMLElement;
const focused = () => describe(document.activeElement ?? document.body);

await act(() => root.render(<Cart />));
console.log(accessibilityTree(container));
console.log(`broken id references: ${checkIdRefs(container).length}`);
console.log(`"Apply" class="${button("Apply").className}"`);

const input = getByRole(container, "textbox", { name: "Coupon code" });
if (!(input instanceof HTMLInputElement)) throw new Error("not an input");
input.value = "10% off";
await act(() => button("Apply").click());
console.log(`bad coupon: ${describeField(input)}\n  focus ${focused()}`);

button("Remove Widget").focus();
await act(() => button("Remove Widget").click());
const statusText = getByRole(container, "status").textContent;
console.log(`removed: focus ${focused()}, status "${statusText}"`);

const opener = button("Clear cart");
opener.focus();
await act(() => opener.click());
console.log(`opened: ${describe(getByRole(container, "dialog"))}, focus ${focused()}`);
const dialog = container.querySelector("dialog");
await act(() => dialog?.close()); // Escape's stand-in: happy-dom has no Escape handling
console.log(`closed: focus ${focused()}`);

for (const fg of ["#767676", "#777777"]) {
  const ratio = contrastRatio(fg, "#ffffff");
  console.log(`${fg} on #ffffff ${ratio.toFixed(4)} ${ratio >= 4.5 ? "PASS" : "FAIL"}`);
}
await act(() => root.unmount());
await cleanup();
