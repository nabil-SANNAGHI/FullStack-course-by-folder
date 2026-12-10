import { headers } from "next/headers";

const API = "http://localhost:3130";

type Payload = { counter: number; at: string };

async function read(path: string): Promise<Payload> {
  const res = await fetch(API + path);
  return (await res.json()) as Payload;
}

export default async function DedupePage() {
  await headers();
  const first = await read("/same");
  const second = await read("/same");
  return (
    <p data-dedupe="true">
      {first.counter} / {second.counter}
    </p>
  );
}