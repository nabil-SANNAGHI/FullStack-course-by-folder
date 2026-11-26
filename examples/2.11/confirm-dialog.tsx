// file: examples/2.11/confirm-dialog.tsx
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";

type Props = {
  open: boolean; // the parent's state is the source of truth
  title: string;
  onClose: () => void; // runs however the dialog closed (Escape too): sync the state
  initialFocusRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
};

export function ConfirmDialog(props: Props) {
  const { open, title, onClose, initialFocusRef, children } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const titleId = useId();

  // The <dialog> is an external system: the effect makes it match the `open` prop.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (open && !dialog.open) {
      opener.current = document.activeElement; // remember where to come back to
      dialog.showModal();
      initialFocusRef?.current?.focus(); // after showModal: the content is now focusable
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
    <dialog ref={dialogRef} aria-labelledby={titleId} onClose={onClose}>
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  );
}
