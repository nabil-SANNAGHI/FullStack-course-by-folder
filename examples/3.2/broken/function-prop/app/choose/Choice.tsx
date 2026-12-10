"use client";

export function Choice({ onSelect }: { onSelect: () => void }) {
  return <button onClick={onSelect}>Choose</button>;
}
