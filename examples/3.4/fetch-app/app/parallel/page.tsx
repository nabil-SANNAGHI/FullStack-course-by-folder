import { headers } from "next/headers";

const API = "http://localhost:3130";

type Payload = { counter: number; at: string };

async function read(path: string): Promise<Payload> {
  const res = await fetch(API + path);
  return (await res.json()) as Payload;
}

export default async function ParallelPage() {
  await headers();
  const [a, b] = await Promise.all([
    read("/par-a?ms=600"),
    read("/par-b?ms=600"),
  ]);
  return <p>{a.counter} and {b.counter}</p>;
}