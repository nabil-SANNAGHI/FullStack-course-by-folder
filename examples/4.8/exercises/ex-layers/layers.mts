// file: examples/4.8/exercises/ex-layers/layers.mts
// Exercise 1 (Sections 4.8.2, 4.8.3): merge three layers of settings and report which
// layer won each name. From weakest to strongest: the text of a .env file, the
// environment, the command-line flags. A value that is `undefined` is not set; an empty
// string is set. Today the flags are ignored and `source` stays empty. Fix it.
import { parseEnv } from "node:util";

export type Layer = "file" | "env" | "flag";
export type Settings = Readonly<Record<string, string | undefined>>;

export interface Layered {
  readonly values: Record<string, string>; // the winning value of each name
  readonly source: Record<string, Layer>; // the layer it came from
}

export function layerEnv(fileText: string, env: Settings, flags: Settings): Layered {
  const values: Record<string, string> = {};
  for (const [name, value] of Object.entries({ ...parseEnv(fileText), ...env })) {
    if (value !== undefined) values[name] = value;
  }
  void flags;
  return { values, source: {} };
}
