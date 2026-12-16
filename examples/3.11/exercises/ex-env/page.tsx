// file: examples/3.11/exercises/ex-env/page.tsx
// Starter. run-all.sh copies it to app/ex-env/page.tsx of deploy-app. The line below
// shows the value `next build` saw; make it show the value of the running process.
export default function Page() {
  return (
    <main>
      <p>{`greeting: ${process.env.GREETING ?? "unset"}`}</p>
    </main>
  );
}
