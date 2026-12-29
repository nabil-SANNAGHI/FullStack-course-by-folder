// file: examples/5.2/layers/app-error-cut.mts
// A CUT COPY of AppError (Section 1.7.2) with the one code these examples use.
export type ErrorCode = "INVALID_INPUT";

export class AppError extends Error {
  name = "AppError";
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
