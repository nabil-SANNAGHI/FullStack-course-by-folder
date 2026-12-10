import { headers } from "next/headers";

const API = "http://localhost:3130";

type Payload = { counter: number; at: string };

async function read(path: string): Promise<Payload> {
  const res = await fetch(API + path);
  return (await res.json()) as Payload;
}

export default async function SequentialPage() {
  await headers();
  const a = await read("/seq-a?ms=600");
  const b = await read("/seq-b?ms=600");
  return <p>{a.counter} then {b.counter}</p>;
}