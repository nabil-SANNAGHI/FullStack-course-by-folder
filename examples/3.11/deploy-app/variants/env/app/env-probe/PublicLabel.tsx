"use client";

// NEXT_PUBLIC_ names are replaced by their build-time value in client code.
export function PublicLabel() {
  return <p>{`public: ${process.env.NEXT_PUBLIC_LABEL ?? "unset"}`}</p>;
}
