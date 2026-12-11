// file: examples/3.7/draft/routes/preview/page.tsx
import { readHeadline } from "@/src/headline";

export default async function Preview() {
  return <p>headline: {await readHeadline()}</p>;
}
