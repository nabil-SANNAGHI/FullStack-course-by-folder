import "server-only";
import { type Env, readEnv } from "./env";

let cached: Env | undefined;

// The validated environment, read once. Only server code may import this module; no
// route does yet (Chapter 8.11 reads it).
export function serverEnv(): Env {
  cached ??= readEnv(process.env);
  return cached;
}
