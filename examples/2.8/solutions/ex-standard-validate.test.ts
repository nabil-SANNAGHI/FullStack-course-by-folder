// file: examples/2.8/solutions/ex-standard-validate.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { StandardSchemaV1 } from "../standard-schema.ts";
import { validateForm } from "./ex-standard-validate.ts";

const taken = new Set(["ada"]);

// No library: a plain object with "~standard" and an async validate.
const signupSchema: StandardSchemaV1<unknown, { name: string }> = {
  "~standard": {
    version: 1,
    vendor: "hand-written",
    async validate(value) {
      await new Promise((resolve) => setTimeout(resolve, 10)); // an async rule
      const name = String((value as { name?: unknown }).name ?? "").trim();
      if (name === "") return { issues: [{ message: "Enter a name." }] }; // no path
      if (taken.has(name)) {
        return { issues: [{ message: "That name is taken.", path: [{ key: "name" }] }] };
      }
      return { value: { name } };
    },
  },
};

const form = (name: string) => {
  const formData = new FormData();
  formData.set("name", name);
  return formData;
};

test("a free name passes and returns the schema's output", async () => {
  assert.deepEqual(await validateForm(signupSchema, form(" grace ")),
    { ok: true, data: { name: "grace" } });
});

test("issues map to fields by path, or to the form without one", async () => {
  assert.deepEqual(await validateForm(signupSchema, form("ada")),
    { ok: false, fieldErrors: { name: ["That name is taken."] }, formErrors: [] });
  assert.deepEqual(await validateForm(signupSchema, form("")),
    { ok: false, fieldErrors: {}, formErrors: ["Enter a name."] });
});
