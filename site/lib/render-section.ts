// Processes a section once per build worker: generateMetadata and the page both need
// it, and Shiki highlighting is the slow part of the build.
import { getBook, type Section } from "./content.ts";
import { bookResolver, processMarkdown } from "./markdown/pipeline.ts";

const cache = new Map<string, ReturnType<typeof processMarkdown>>();

export function processSection(section: Section) {
  const key = `${section.id}:${section.source.length}`;
  let result = cache.get(key);
  if (!result) {
    result = processMarkdown(section.source, {
      file: section.repoPath,
      resolve: bookResolver(getBook()),
      warn: (message) => console.warn(`[book] ${message}`),
    });
    if (process.env.NODE_ENV === "production") cache.set(key, result);
  }
  return result;
}
