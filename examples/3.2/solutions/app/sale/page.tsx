import { SaleBanner } from "./SaleBanner";

export default function SalePage() {
  return (
    <main>
      <h1>Sale</h1>
      <SaleBanner endsAt={new Date("2026-12-24T00:00:00Z")} />
    </main>
  );
}
