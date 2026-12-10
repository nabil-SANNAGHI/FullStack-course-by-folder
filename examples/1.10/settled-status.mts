// PromiseSettledResult is a discriminated union on `status` (Section 1.6.5).
function reveal(_value: unknown): void {}

const results = await Promise.allSettled([Promise.resolve(40), Promise.reject(new Error("down"))]);

for (const result of results) {
  if (result.status === "fulfilled") {
    reveal(result);
    console.log("ok", result.value);
  } else {
    reveal(result);
    console.log("failed", result.reason.message);
  }
}
