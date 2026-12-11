// file: examples/3.7/draft/routes/banner/page.tsx
import { draftMode } from "next/headers";

export default async function Banner() {
  const { isEnabled } = await draftMode();
  return <p>draft mode: {String(isEnabled)}</p>;
}
