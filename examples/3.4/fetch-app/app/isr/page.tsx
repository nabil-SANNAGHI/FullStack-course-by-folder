const API = "http://localhost:3130";

type Payload = { counter: number; at: string };

async function read(path: string): Promise<Payload> {
  const res = await fetch(API + path);
  return (await res.json()) as Payload;
}

export default async function IsrPage() {
  const res = await fetch(API + "/isr", { next: { revalidate: 2 } });
  const data = (await res.json()) as Payload;
  return <p>{data.counter} at {data.at}</p>;
}