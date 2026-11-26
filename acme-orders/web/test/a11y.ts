// file: acme-orders/web/test/a11y.ts
// A copy of examples/2.11/a11y.ts (Sections 2.11.2 and 2.11.3), not an import: the
// project does not depend on the book's examples. Accessibility queries for tests, built
// on dom-accessibility-api 0.7.1; they approximate what a browser exposes to assistive
// technology, they are not its tree. Chapter 10.5 replaces them with Testing Library.
import {
  computeAccessibleDescription,
  computeAccessibleName,
  getRole,
  isDisabled,
  isInaccessible,
} from "dom-accessibility-api";

// Explicit `role` attribute first, else the tag's implicit role; null for div and span.
export const roleOf = (el: Element): string | null => getRole(el);
export const nameOf = (el: Element): string => computeAccessibleName(el);
export const descriptionOf = (el: Element): string => computeAccessibleDescription(el);

// Hidden by aria-hidden, the hidden attribute, display: none or visibility: hidden
// (the library checks the element and its ancestors), or inside `inert` (we check it).
export function isExposed(el: Element): boolean {
  return !isInaccessible(el) && el.closest("[inert]") === null;
}

// "presentation" and "none" remove an element's own role, so they are not listed.
function hasRole(el: Element): boolean {
  const role = roleOf(el);
  return role !== null && role !== "presentation" && role !== "none";
}

// One line per element: role "name", a few states, then (description) if any.
const STATES = ["aria-expanded", "aria-pressed", "aria-sort", "aria-rowcount"];
export function describe(el: Element): string {
  const states = STATES.filter((attr) => el.hasAttribute(attr)).map(
    (attr) => ` ${attr.slice(5)}=${el.getAttribute(attr)}`,
  );
  if (isDisabled(el)) states.push(" disabled");
  const index = el.getAttribute("aria-rowindex");
  if (index !== null) states.push(` rowindex=${index}`);
  const description = descriptionOf(el);
  const tail = description === "" ? "" : ` (${description})`;
  return `${roleOf(el)} "${nameOf(el)}"${states.join("")}${tail}`;
}

export type RoleOptions = { name?: string | RegExp };

export function queryAllByRole(root: Element, role: string, options: RoleOptions = {}) {
  const { name } = options;
  return [...root.querySelectorAll("*")].filter((el) => {
    if (!isExposed(el) || roleOf(el) !== role) return false;
    if (name === undefined) return true;
    return typeof name === "string" ? nameOf(el) === name : name.test(nameOf(el));
  });
}

// Exactly one match, or an error that lists what assistive technology would find.
export function getByRole(root: Element, role: string, options: RoleOptions = {}) {
  const found = queryAllByRole(root, role, options);
  if (found.length === 1 && found[0] !== undefined) return found[0];
  const available = [...root.querySelectorAll("*")]
    .filter((el) => isExposed(el) && hasRole(el))
    .map((el) => `  ${roleOf(el)} "${nameOf(el)}"`);
  const { name } = options;
  const quoted = typeof name === "string" ? `"${name}"` : String(name);
  const wanted = name === undefined ? "" : ` ${quoted}`;
  throw new Error(`${found.length} elements with role ${role}${wanted}. Exposed:\n` +
    available.join("\n"));
}

// The chapter's stand-in for the accessibility tree: elements without a role (div,
// span) are skipped but their children are kept; hidden subtrees are dropped whole.
export function accessibilityTree(root: Element): string {
  const lines: string[] = [];
  const walk = (el: Element, depth: number): void => {
    if (!isExposed(el)) return;
    const listed = hasRole(el);
    if (listed) lines.push(`${"  ".repeat(depth)}${describe(el)}`);
    for (const child of el.children) walk(child, listed ? depth + 1 : depth);
  };
  for (const child of root.children) walk(child, 0);
  return lines.join("\n");
}

// Section 2.11.3: a form field as assistive technology gets it, with aria-invalid.
export function describeField(el: Element): string {
  const invalid = el.getAttribute("aria-invalid");
  const state = invalid === null ? "" : ` invalid=${invalid}`;
  const description = descriptionOf(el);
  const tail = description === "" ? "" : ` (${description})`;
  return `${roleOf(el)} "${nameOf(el)}"${state}${tail}`;
}

// Section 2.11.9: every id in aria-labelledby or aria-describedby must exist in the
// document. A missing one is skipped silently by the name computation, so list them.
const ID_REFS = ["aria-labelledby", "aria-describedby"];
export function checkIdRefs(root: Element): string[] {
  const problems: string[] = [];
  for (const el of [root, ...root.querySelectorAll("*")]) {
    for (const attr of ID_REFS) {
      for (const id of el.getAttribute(attr)?.split(/\s+/).filter(Boolean) ?? []) {
        if (el.ownerDocument.getElementById(id) !== null) continue;
        problems.push(`<${el.localName}> ${attr}="${id}": no element with this id`);
      }
    }
  }
  return problems;
}
