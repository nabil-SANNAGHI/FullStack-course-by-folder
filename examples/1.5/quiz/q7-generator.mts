// file: examples/1.5/quiz/q7-generator.mts
function* steps(): Generator<string, string, undefined> {
  console.log("start");
  yield "a";
  console.log("after a");
  yield "b";
  return "done";
}

console.log(steps().take(1).toArray());
const gen = steps();
console.log([...gen], [...gen]);
