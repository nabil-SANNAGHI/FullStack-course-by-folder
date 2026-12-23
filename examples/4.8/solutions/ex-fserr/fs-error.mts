// file: examples/4.8/solutions/ex-fserr/fs-error.mts
// Solution to exercise 4 (Section 4.8.16): read `code` from an Error, pick the answer
// from it, and pass the original on as the cause.
export interface AppErrorInit {
  readonly status: number;
  readonly code: string;
  readonly message: string;
  readonly operational: boolean;
  readonly cause: unknown;
}

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly operational: boolean;

  constructor(init: AppErrorInit) {
    super(init.message, { cause: init.cause });
    this.name = "AppError";
    this.status = init.status;
    this.code = init.code;
    this.operational = init.operational;
  }
}

export function mapFsError(error: unknown): AppError {
  const fsCode = Error.isError(error) && "code" in error ? error.code : undefined;
  if (fsCode === "ENOENT") {
    return new AppError({
      status: 404,
      code: "NOT_FOUND",
      message: "not found", // not the path: a caller learns nothing about the disk
      operational: true,
      cause: error,
    });
  }
  if (fsCode === "EACCES" || fsCode === "ENOSPC") {
    return new AppError({
      status: 500,
      code: "STORAGE_FAILED",
      message: "",
      operational: true,
      cause: error,
    });
  }
  return new AppError({
    status: 500,
    code: "INTERNAL",
    message: "",
    operational: false,
    cause: error,
  });
}
