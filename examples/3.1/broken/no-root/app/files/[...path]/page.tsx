export default async function FilePage({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  return <h1>{`File: ${path.join("/")}`}</h1>;
}
