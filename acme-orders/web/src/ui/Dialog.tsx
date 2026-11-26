// file: acme-orders/web/src/ui/Dialog.tsx
// Acme's modal dialog primitive: Section 2.11.5's ConfirmDialog on the native <dialog>,
// styled with tokens. The `open` prop is the source of truth; the effect syncs the DOM.
import { useEffect, useId, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import styles from "./Dialog.module.css";

type DialogProps = {
  open: boolean;
  title: string; // the visible heading, and the dialog's accessible name
  onClose: () => void; // runs however it closed (Escape, close(), the prop): sync state
  initialFocusRef?: RefObject<HTMLElement | null>; // else the browser picks (MDN)
  children: ReactNode;
};

export function Dialog({ open, title, onClose, initialFocusRef, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const titleId = useId();

  // No cleanup, on purpose: Strict Mode runs this effect twice on mount, and a cleanup
  // calling close() would close the dialog it just opened (Section 2.11.8 tests it).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (open && !dialog.open) {
      opener.current = document.activeElement; // remember where to come back to
      dialog.showModal();
      initialFocusRef?.current?.focus(); // after showModal: the content is focusable
    } else if (!open && dialog.open) {
      dialog.close();
    }
    if (!open && opener.current !== null) {
      const back = opener.current;
      opener.current = null;
      // Back to the opener if it is still on the page; otherwise the parent decides.
      if (back instanceof HTMLElement && back.isConnected) back.focus();
    }
  }, [open, initialFocusRef]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <h2 className={styles.title} id={titleId}>{title}</h2>
      {children}
    </dialog>
  );
}
