// file: examples/2.6/solutions/ex-optimistic-note.tsx
import { useMutation, useQuery } from "@tanstack/react-query";
import { sleep } from "../dom.ts";

// A tiny notes server for one order; failNext(n) makes the next n writes fail.
export function createNotesApi(latencyMs = 20) {
  const notes = ["first"];
  let failuresLeft = 0;
  return {
    failNext(count: number) {
      failuresLeft = count;
    },
    async getNotes(): Promise<string[]> {
      await sleep(latencyMs);
      return [...notes]; // a copy, as a network response would be
    },
    async addNote(text: string): Promise<string> {
      await sleep(latencyMs);
      if (failuresLeft > 0) {
        failuresLeft -= 1;
        throw new Error("fake API: addNote failed");
      }
      notes.push(text);
      return text;
    },
  };
}
export type NotesApi = ReturnType<typeof createNotesApi>;

const notesKey = ["tenants", "acme-us", "orders", "A-1001", "notes"] as const;

export function Notes({ api }: { api: NotesApi }) {
  const notes = useQuery({ queryKey: notesKey, queryFn: api.getNotes });
  const addNote = useMutation({
    mutationFn: api.addNote,
    onMutate: async (text, { client }) => {
      await client.cancelQueries({ queryKey: notesKey }); // no refetch may overwrite us
      const snapshot = client.getQueryData<string[]>(notesKey);
      client.setQueryData<string[]>(notesKey, (old = []) => [...old, text]); // new array
      return { snapshot };
    },
    onError: (_error, _text, onMutateResult, { client }) => {
      client.setQueryData(notesKey, onMutateResult?.snapshot); // roll back
    },
    onSettled: (_data, _error, _text, _result, { client }) =>
      client.invalidateQueries({ queryKey: notesKey }), // reconcile with the server
  });
  return (
    <section>
      <ul>{notes.data?.map((note) => <li key={note}>{note}</li>)}</ul>
      {addNote.isError && <p role="alert">Note not saved</p>}
      <button disabled={addNote.isPending} onClick={() => addNote.mutate("second")}>
        Add note
      </button>
    </section>
  );
}
