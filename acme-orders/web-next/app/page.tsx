import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <h1>Acme Orders</h1>
      <p>Browse the <Link href="/catalog">catalog</Link>.</p>
    </main>
  );
}
