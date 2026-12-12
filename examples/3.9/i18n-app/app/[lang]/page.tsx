// file: examples/3.9/i18n-app/app/[lang]/page.tsx
import { getDictionary } from "@/src/i18n/dictionaries";

export default async function Page() {
  const dict = await getDictionary();
  return <button>{dict.add}</button>;
}
