"use client";

import { useState } from "react";

export function Choice() {
  const [chosen, setChosen] = useState(false);
  return <button onClick={() => setChosen(true)}>{`Chosen: ${chosen}`}</button>;
}
