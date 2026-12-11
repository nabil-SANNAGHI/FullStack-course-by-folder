// file: examples/3.6/actions-app/app/forms/LocalForm.tsx
"use client";

export function LocalForm() {
  return (
    <form action={(formData: FormData) => console.log(formData.get("note"))}>
      <input name="note" defaultValue="hello" />
      <button type="submit">Log note</button>
    </form>
  );
}
