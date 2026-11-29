"use client";
// Scrolls the sidebar so the current section is visible (chapter 2.11's sections
// sit far down the list).
import { useEffect } from "react";

export function ActiveIntoView() {
  useEffect(() => {
    // Not scrollIntoView(): that also scrolls the page, which would override a
    // #fragment in the URL. Only the sidebar's own scroll position changes.
    const sidebar = document.querySelector<HTMLElement>(".sidebar-desktop");
    const link = sidebar?.querySelector<HTMLElement>("[aria-current='page']");
    if (!sidebar || !link || sidebar.scrollHeight <= sidebar.clientHeight) return;
    const top = link.getBoundingClientRect().top - sidebar.getBoundingClientRect().top;
    if (top < 0 || top > sidebar.clientHeight - link.offsetHeight) {
      sidebar.scrollTop += top - sidebar.clientHeight / 3;
    }
  }, []);
  return null;
}
