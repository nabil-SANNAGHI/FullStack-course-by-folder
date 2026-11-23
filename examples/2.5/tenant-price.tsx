// file: examples/2.5/tenant-price.tsx
import { createContext, use } from "react";
import { renderToString } from "react-dom/server";

type Tenant = { id: string; currency: string; locale: string };

// No meaningful default tenant exists, so the default is null (Section 2.5.4).
const TenantContext = createContext<Tenant | null>(null);

// Price sits deep in the tree and reads the tenant without any props carrying it.
function Price({ amountMinor }: { amountMinor: number }) {
  const tenant = use(TenantContext);
  if (tenant === null) return <span>no tenant</span>;
  const { currency, locale } = tenant;
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 0;
  return <span>{format.format(amountMinor / 10 ** digits)}</span>;
}

// The middle layers take no tenant, currency or locale props.
function TotalRow({ amountMinor }: { amountMinor: number }) {
  return <p>Total: <Price amountMinor={amountMinor} /></p>;
}

function OrderPage({ amountMinor }: { amountMinor: number }) {
  return <main><section><TotalRow amountMinor={amountMinor} /></section></main>;
}

const tenants: Tenant[] = [
  { id: "acme-us", currency: "USD", locale: "en-US" },
  { id: "acme-jp", currency: "JPY", locale: "ja-JP" },
];

// The same 12500 minor units: 125.00 dollars (cents) or 12,500 yen (no minor unit).
for (const tenant of tenants) {
  const page = <OrderPage amountMinor={12500} />;
  console.log(renderToString(<TenantContext value={tenant}>{page}</TenantContext>));
}
