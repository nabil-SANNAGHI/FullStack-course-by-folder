// file: acme-orders/web/src/tenant/TenantContext.test.tsx
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToString } from "react-dom/server";
import type { Money } from "../domain/money.ts";
import { TenantProvider, useFormatMoney, useTenant } from "./TenantContext.tsx";
import type { Tenant } from "./TenantContext.tsx";

const us: Tenant = { id: "acme-us", currency: "USD", locale: "en-US" };
const jp: Tenant = { id: "acme-jp", currency: "JPY", locale: "ja-JP" };

// A tiny reader: the tenant id and one amount formatted for that tenant.
function Price({ money }: { money: Money }) {
  const { id } = useTenant();
  const format = useFormatMoney();
  return <p>{`${id} ${format(money)}`}</p>;
}

test("useTenant outside a provider throws a clear error", () => {
  const orphan = <Price money={{ amountMinor: 1499, currency: "USD" }} />;
  assert.throws(() => renderToString(orphan), {
    message: "useTenant must be used inside <TenantProvider>",
  });
});

test("formats with the tenant's currency and locale", () => {
  const dollars = { amountMinor: 1499, currency: "USD" };
  const yen = { amountMinor: 1499, currency: "JPY" }; // yen have no minor digits
  const html = renderToString(
    <>
      <TenantProvider tenant={us}><Price money={dollars} /></TenantProvider>
      <TenantProvider tenant={jp}><Price money={yen} /></TenantProvider>
    </>,
  );
  assert.equal(html, "<p>acme-us $14.99</p><p>acme-jp ￥1,499</p>");
});

test("the nearest provider wins", () => {
  const html = renderToString(
    <TenantProvider tenant={us}>
      <TenantProvider tenant={jp}>
        <Price money={{ amountMinor: 500, currency: "JPY" }} />
      </TenantProvider>
    </TenantProvider>,
  );
  assert.equal(html, "<p>acme-jp ￥500</p>");
});

test("an amount in another currency throws instead of showing a wrong symbol", () => {
  const ui = (
    <TenantProvider tenant={jp}>
      <Price money={{ amountMinor: 1499, currency: "USD" }} />
    </TenantProvider>
  );
  assert.throws(() => renderToString(ui), {
    name: "RangeError",
    message: "expected an amount in JPY, got USD",
  });
});
