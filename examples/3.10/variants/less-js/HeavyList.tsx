// file: examples/3.10/variants/less-js/HeavyList.tsx
"use client";

import { words } from "../../../src/lab/heavyData";

export default function HeavyList() {
  return <p id="heavy">{words.length} words, first {words[0]}</p>;
}
