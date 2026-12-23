// file: examples/4.9/quiz/quiz-child.mts
// A forked child for quiz items 3 and 9: it describes the message it got.
import { getContext } from "../request-context.mts";

process.on("message", (message: { map: unknown }) => {
  const kind = message.map instanceof Map ? "Map" : JSON.stringify(message.map);
  process.send?.(`map arrived as ${kind}; getContext() ${String(getContext())}`);
});
