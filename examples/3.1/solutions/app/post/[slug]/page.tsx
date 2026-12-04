import { notFound } from "next/navigation";

const POSTS: Record<string, string> = {
  "hello-world": "Hello world",
  "second-post": "Second post",
};

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const title = POSTS[slug];
  if (!title) notFound();
  return <h1>{`Post: ${title}`}</h1>;
}
