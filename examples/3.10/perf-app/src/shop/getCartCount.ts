import { countItems } from "./cartStore";
import { getSession } from "./session";

export async function getCartCount(): Promise<number> {
  const session = await getSession();
  return session === null ? 0 : countItems(session.tenant, session.user);
}
