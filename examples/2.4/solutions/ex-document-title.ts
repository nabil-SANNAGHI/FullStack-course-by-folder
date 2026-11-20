// file: examples/2.4/solutions/ex-document-title.ts
import { useEffect } from "react";

// Shows `title` in the browser tab while the caller is mounted. The cleanup restores
// the title that was there before this run, on a title change and on unmount.
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
