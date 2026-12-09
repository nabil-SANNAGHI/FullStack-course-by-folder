export default async function DocsPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  return <h1>{`Docs: ${(slug ?? ["index"]).join(" / ")}`}</h1>;
}
