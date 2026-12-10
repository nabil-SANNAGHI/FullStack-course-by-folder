// file: examples/1.11/broken/no-infer.mts
function setStatus<T extends string>(allowed: readonly T[], status: NoInfer<T>): T {
  return allowed.includes(status) ? status : (allowed[0] ?? status);
}

export const next = setStatus(["draft", "placed"], "shipped");
