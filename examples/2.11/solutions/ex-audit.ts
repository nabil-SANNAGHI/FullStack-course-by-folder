// file: examples/2.11/solutions/ex-audit.ts
// checkIdRefs (Section 2.11.9) plus three more checks. Like the helper, it approximates;
// it finds mistakes, it cannot prove a page accessible.
import { checkIdRefs, isExposed, nameOf, roleOf } from "../a11y.ts";

const CONTROL_ROLES = ["button", "link", "textbox", "searchbox", "checkbox", "combobox"];
const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";

export function auditAccessibility(root: Element): string[] {
  const problems = checkIdRefs(root);
  for (const el of [root, ...root.querySelectorAll("*")]) {
    const role = roleOf(el);
    // Hidden controls are not announced, so only exposed ones need a name.
    if (role !== null && CONTROL_ROLES.includes(role) && isExposed(el) &&
      nameOf(el) === "") {
      problems.push(`<${el.localName}> ${role} has no accessible name`);
    }
    const tabindex = el.getAttribute("tabindex");
    if (tabindex !== null && Number(tabindex) > 0) {
      problems.push(`<${el.localName}> tabindex="${tabindex}": positive tab order`);
    }
    // Tab still reaches these, but a screen reader announces nothing.
    if (el.closest('[aria-hidden="true"]') !== null && el.matches(FOCUSABLE) &&
      (el as HTMLElement).tabIndex >= 0) {
      problems.push(`<${el.localName}> focusable inside aria-hidden`);
    }
  }
  return problems;
}
