// file: examples/4.8/solutions/ex-layers/layers.mts
// Solution to exercise 1 (Section 4.8.16): apply the layers weakest first; a later
// layer overwrites the value and the source of a name, and `undefined` is skipped.
import { parseEnv } from "node:util";

export type Layer = "file" | "env" | "flag";
export type Settings = Readonly<Record<string, string | undefined>>;

export interface Layered {
  readonly values: Record<string, string>; // the winning value of each name
  readonly source: Record<string, Layer>; // the layer it came from
}

export function layerEnv(fileText: string, env: Settings, flags: Settings): Layered {
  const values: Record<string, string> = {};
  const source: Record<string, Layer> = {};
  const layers: readonly (readonly [Layer, Settings])[] = [
    ["file", parseEnv(fileText)],
    ["env", env],
    ["flag", flags],
  ];
  for (const [layer, settings] of layers) {
    for (const [name, value] of Object.entries(settings)) {
      if (value === undefined) continue; // not set in this layer
      values[name] = value;
      source[name] = layer;
    }
  }
  return { values, source };
}
