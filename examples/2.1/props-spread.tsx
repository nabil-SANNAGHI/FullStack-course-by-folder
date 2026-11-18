// file: examples/2.1/props-spread.tsx
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// A link description from an API; the extra field was not supposed to be there.
const fromApi = JSON.parse(
  '{"href":"/help","dangerouslySetInnerHTML":{"__html":"<img src=x onerror=alert(1)>"}}',
) as ComponentProps<"a">;

function UnsafeLink(props: ComponentProps<"a">) {
  return <a {...props} />; // every field becomes a prop, including the raw HTML
}

function SafeLink({ href, label }: Readonly<{ href: string; label: string }>) {
  return <a href={href}>{label}</a>; // only the fields this component names
}

console.log("unsafe:", renderToStaticMarkup(<UnsafeLink {...fromApi} />));
console.log("safe:  ", renderToStaticMarkup(<SafeLink href="/help" label="Help" />));
