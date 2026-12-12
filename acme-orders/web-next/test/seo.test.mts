import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "../proxy";
import { listProducts } from "../src/products/listProducts";
import { jsonLdString, productJsonLd, productMetadata } from "../src/seo/productMetadata";
import { robotsRules, sitemapEntries } from "../src/seo/sitemapEntries";

const tea = { sku: "tea-01", name: "Green tea", priceCents: 450 };

test("seo: a product gives its title, description and relative canonical", () => {
  const meta = productMetadata(tea);
  assert.equal(meta.title, "Green tea");
  assert.equal(meta.description, "Buy Green tea for 450 cents.");
  assert.equal(meta.alternates?.canonical, "/catalog/tea-01");
});

test("seo: an unknown product gets the Not found title and nothing else", () => {
  assert.deepEqual(productMetadata(undefined), { title: "Not found" });
});

test("seo: the sitemap lists the catalog and the three products, absolute", () => {
  const urls = sitemapEntries(listProducts()).map((entry) => entry.url);
  assert.deepEqual(urls, [
    "https://shop.example.com/catalog",
    "https://shop.example.com/catalog/tea-01",
    "https://shop.example.com/catalog/tea-02",
    "https://shop.example.com/catalog/cup-02",
  ]);
});

test("seo: the sitemap never lists a guarded path", () => {
  const urls = sitemapEntries(listProducts()).map((entry) => entry.url);
  assert.equal(urls.some((url) => /\/(backoffice|staff|api)/.test(url)), false);
});

test("seo: robots disallows the guarded prefixes and names the sitemap", () => {
  const rules = robotsRules.rules;
  assert.ok(!Array.isArray(rules));
  assert.deepEqual(rules.disallow, ["/backoffice", "/staff", "/api"]);
  assert.equal(robotsRules.sitemap, "https://shop.example.com/sitemap.xml");
});

test("seo: JSON-LD escapes < so a name cannot close the script", () => {
  const text = jsonLdString({ name: "Tea</script><b>x" });
  assert.equal(text.includes("<"), false);
  assert.equal((JSON.parse(text) as { name: string }).name, "Tea</script><b>x");
  assert.match(productJsonLd(tea), /"@type":"Product".*"sku":"tea-01"/);
});

test("seo: Proxy answers the search files and the card without a redirect", () => {
  for (const path of ["/robots.txt", "/sitemap.xml", "/catalog/tea-01/opengraph-image"]) {
    const response = proxy(new NextRequest(`http://localhost:3000${path}`));
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("location"), null, path);
  }
});
