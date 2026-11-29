import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="not-found">
      <h1>Page not found</h1>
      <p>This page does not exist, or the section has not been published yet.</p>
      <Link className="button button-primary" href="/">
        Back to the contents
      </Link>
    </main>
  );
}
