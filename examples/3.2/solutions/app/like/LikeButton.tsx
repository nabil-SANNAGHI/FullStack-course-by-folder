"use client";

import { useState } from "react";

export function LikeButton() {
  const [liked, setLiked] = useState(false);
  return (
    <button onClick={() => setLiked(!liked)}>
      {`${liked ? "Unlike" : "Like"} (0)`}
    </button>
  );
}
