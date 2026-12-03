// file: examples/1.8/dual-fixed/errors.mts
// The ES module build: what `import "dual-demo"` loads.
export class AppError extends Error {
  readonly code: string;
  constructor(message: string, code: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

export function invalidOrder(message: string): AppError {
  return new AppError(message, "INVALID_ORDER");
}
