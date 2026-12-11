// file: examples/3.6/clinic-app/app/admin/session.ts
import { cookies } from "next/headers";

// Fixed token for the lab; a real session id is random (Section 8.6).
export async function isStaff(): Promise<boolean> {
  return (await cookies()).get("session")?.value === "tok-staff";
}
