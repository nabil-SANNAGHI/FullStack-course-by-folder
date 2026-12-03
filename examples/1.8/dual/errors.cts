// file: examples/1.8/dual/errors.cts
// The CommonJS build of the same code: what `require("dual-demo")` loads.
class AppError extends Error {
  readonly code: string;
  constructor(message: string, code: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

function invalidOrder(message: string): AppError {
  return new AppError(message, "INVALID_ORDER");
}

module.exports = { AppError, invalidOrder };
