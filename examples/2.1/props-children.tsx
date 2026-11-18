// file: examples/2.1/props-children.tsx
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

type CardProps = {
  title: string;
  tone?: "plain" | "warning";
  children: ReactNode;
};

function Card({ title, tone = "plain", children }: CardProps) {
  return (
    <section className={`card ${tone}`}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Price({ cents }: { cents: number }) {
  return <p>{cents} cents</p>;
}

console.log(renderToStaticMarkup(<Card title="Mug">Ceramic, 350 ml</Card>));
console.log(
  renderToStaticMarkup(
    <Card title="Tee" tone="warning">
      <Price cents={1999} />
      <p>Only 2 left</p>
    </Card>,
  ),
);

const element = <Card title="Mug">Ceramic, 350 ml</Card>;
console.log("props seen by Card:", element.props);
