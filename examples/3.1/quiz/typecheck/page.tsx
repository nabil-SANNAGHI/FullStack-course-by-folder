type Props = { searchParams: Promise<{ term?: string }> };

export default function SearchPage({ searchParams }: Props) {
  return <h1>{searchParams.term ?? "all"}</h1>;
}
