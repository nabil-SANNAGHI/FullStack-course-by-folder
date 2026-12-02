// file: examples/1.5/generator-basics.mts
// function*: a generator function; calling it runs none of the body yet
function* steps(): Generator<string, void, undefined> {
  console.log("start");
  yield "a"; // pause here and hand out "a"
  console.log("after a");
  yield "b";
  console.log("end");
}

for (const step of steps()) {
  console.log("got", step);
  if (step === "a") break; // break calls return(): the generator never resumes
}

const g = steps(); // a generator object: nothing printed yet
console.log(g[Symbol.iterator]() === g); // an iterator that returns itself
console.log(g.next()); // runs the body up to the first yield
console.log(g.return(undefined)); // closes it early, as break did
console.log(g.next()); // closed: done from now on
