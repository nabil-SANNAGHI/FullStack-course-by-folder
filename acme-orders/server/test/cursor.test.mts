// file: acme-orders/server/test/cursor.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { CursorError, decodeCursor, encodeCursor } from "../src/codec/cursor.mts";

const sample = { createdAtMs: 1_766_188_800_000, id: "ord_\u00e9\u20ac" };

// Another last character that decodes to the same bytes: the text differs from what
// the bytes encode to, which is what the canonical check catches.
function sameBytesOtherText(text: string): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const bytes = Buffer.from(text, "base64url");
  for (const c of alphabet) {
    const other = text.slice(0, -1) + c;
    if (other !== text && Buffer.from(other, "base64url").equals(bytes)) return other;
  }
  throw new Error("no other spelling");
}

test("a cursor round-trips and is URL-safe text", () => {
  const text = encodeCursor(sample);
  assert.match(text, /^[A-Za-z0-9_-]+$/); // no "+", "/" or "=" to escape in a URL
  assert.deepEqual(decodeCursor(text), sample);
});

test("damaged cursors are rejected with CursorError", () => {
  const good = encodeCursor(sample);
  const unknownVersion = Buffer.from(good, "base64url");
  unknownVersion.writeUInt8(2, 0);
  const badUtf8 = Buffer.from(encodeCursor({ createdAtMs: 1, id: "ab" }), "base64url");
  badUtf8.writeUInt8(0xff, 10); // not valid UTF-8 at the start of the id
  const damaged = [
    "",
    "!!!!",
    `${good}=`, // padding is not in the alphabet
    good.slice(0, -2), // truncated
    sameBytesOtherText(good), // same bytes, another spelling
    `${good}AAAA`, // longer than its length byte says
    "AAAA", // well-formed text, too few bytes
    "A".repeat(600),
    unknownVersion.toString("base64url"),
    badUtf8.toString("base64url"),
  ];
  for (const text of damaged) {
    assert.throws(() => decodeCursor(text), CursorError, `accepted ${text.slice(0, 12)}`);
  }
});

test("a forged but well-formed cursor passes: structure is not a signature", () => {
  const forged = encodeCursor({ createdAtMs: sample.createdAtMs, id: "ord_other" });
  assert.equal(decodeCursor(forged).id, "ord_other"); // nothing says who made it
});
