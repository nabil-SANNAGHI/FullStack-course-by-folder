// file: acme-orders/api-express/src/validation/issues.mts
// Zod's issues as one line, `path: message` joined by "; ": the rule of
// parseSupplierOrder (Section 1.12.8), so a message has the same text in both servers.
import type * as z from "zod";

export function formatIssues(issues: readonly z.core.$ZodIssue[]): string {
  return issues
    .map(({ path, message }) =>
      path.length === 0 ? message : `${path.map(String).join(".")}: ${message}`)
    .join("; ");
}
