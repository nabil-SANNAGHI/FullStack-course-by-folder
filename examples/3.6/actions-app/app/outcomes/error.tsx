// file: examples/3.6/actions-app/app/outcomes/error.tsx
"use client";

export default function OutcomesError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  return (
    <main>
      <h1 id="boundary">Error boundary</h1>
      <p id="message">message: {error.message}</p>
      <p id="digest">digest: {error.digest ?? "none"}</p>
    </main>
  );
}
