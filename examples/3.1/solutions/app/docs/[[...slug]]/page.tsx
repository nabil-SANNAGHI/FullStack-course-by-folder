import { notFound } from "next/navigation";

export function generateStaticParams() {
  return [
    { slug: ["api", "orders"] },
    { slug: ["api", "users"] },
  ];
}

export default async function DocsCatchAll({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  if (!slug) return <h1>Docs: index</h1>;
  if (slug[0] !== "api" || slug.length !== 2) notFound();
  return <h1>{`Docs: ${slug[0]}/${slug[1]}`}</h1>;
}
