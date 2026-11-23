// file: acme-orders/web/src/tenant/TenantContext.tsx
import { createContext, use } from "react";
import type { ReactNode } from "react";
import { formatMoney } from "../domain/money.ts";
import type { Money } from "../domain/money.ts";

export type Tenant = {
  readonly id: string; // scopes data kept on this device, such as the saved cart
  readonly currency: string; // ISO 4217 code: every amount shown must be in it
  readonly locale: string; // number and currency format, for example "ja-JP"
};

// Not exported: TenantProvider is the only way in, useTenant the only way out.
// null instead of a default tenant: a missing provider must fail, not show "someone".
const TenantContext = createContext<Tenant | null>(null);

type TenantProviderProps = { tenant: Tenant; children: ReactNode };

export function TenantProvider({ tenant, children }: TenantProviderProps) {
  return <TenantContext value={tenant}>{children}</TenantContext>;
}

export function useTenant(): Tenant {
  const tenant = use(TenantContext);
  if (tenant === null) throw new Error("useTenant must be used inside <TenantProvider>");
  return tenant;
}

// Formats money for the current tenant: currency and locale come from context. An
// amount in another currency is a data bug, so it throws instead of showing it.
export function useFormatMoney(): (money: Money) => string {
  const { currency, locale } = useTenant();
  return (money) => {
    if (money.currency !== currency) {
      throw new RangeError(`expected an amount in ${currency}, got ${money.currency}`);
    }
    return formatMoney(money, locale);
  };
}
