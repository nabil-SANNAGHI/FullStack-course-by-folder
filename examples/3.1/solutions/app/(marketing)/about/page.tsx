const TAGS = ["narrow", "wide", "compact"];

export default async function AboutPage({
  searchParams,
}: {
  searchParams: Promise<{ layout?: string }>;
}) {
  const { layout } = await searchParams;
  const tag = TAGS.includes(layout ?? "") ? layout : "narrow";
  return <p>{`Layout: ${tag}`}</p>;
}
