// file: examples/4.8/exercises/ex-fserr/fs-error.mts
// Exercise 4 (Sections 4.8.4, 4.8.8, 4.5.6): turn a file-system error into an AppError
// the HTTP layer can answer with. Map by `error.code`:
//   ENOENT            -> status 404, code "NOT_FOUND", message "not found", operational
//   EACCES or ENOSPC  -> status 500, code "STORAGE_FAILED", message "", operational
//   anything else     -> status 500, code "INTERNAL", message "", not operational
// (a value that is not an Error is "anything else"). The message of a 5xx says
// nothing and no message holds a path; the original error is always the `cause`.
// Today every error is a 500 INTERNAL. Fix it.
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
  return new AppError({
    status: 500,
    code: "INTERNAL",
    message: "",
    operational: false,
    cause: error,
  });
}
