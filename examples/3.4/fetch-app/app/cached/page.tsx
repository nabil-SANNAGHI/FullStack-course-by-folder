const API = "http://localhost:3130";

type Payload = { counter: number; at: string };

async function read(path: string): Promise<Payload> {
  const res = await fetch(API + path);
  return (await res.json()) as Payload;
}

export default async function CachedPage() {
  const data = await (await fetch(API + "/cached", { cache: "force-cache" })).json();
  return <p>{(data as Payload).counter} at {(data as Payload).at}</p>;
}