// file: examples/2.1/props-readonly.tsx
import { renderToStaticMarkup } from "react-dom/server";

type BadgeProps = { label: string };

function Badge(props: BadgeProps) {
  try {
    props.label = props.label.toUpperCase();
  } catch (error) {
    console.log("caught:", String(error));
  }
  return <span>{props.label}</span>;
}

function FixedBadge(props: Readonly<BadgeProps>) {
  const shown = props.label.toUpperCase();
  return <span>{shown}</span>;
}

console.log(renderToStaticMarkup(<Badge label="new" />));
console.log(renderToStaticMarkup(<FixedBadge label="new" />));
