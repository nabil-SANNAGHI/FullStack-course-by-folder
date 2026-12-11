// file: examples/3.6/broken/inline-in-client.tsx
"use client";

export default function Page() {
  async function save(): Promise<void> {
    "use server";
    console.log("saved");
  }
  return (
    <form action={save}>
      <button type="submit">Save</button>
    </form>
  );
}
