const POSTS = ["hello-world", "second-post"];

export function generateStaticParams() {
  return POSTS.map((slug) => ({ slug }));
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <h1>{`Post: ${slug}`}</h1>;
}
