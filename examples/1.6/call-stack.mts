// file: examples/1.6/call-stack.mts
function inner(): void {
  console.log("    enter inner"); // indentation shows the stack depth
  console.log("    leave inner");
}
function middle(): void {
  console.log("  enter middle");
  inner(); // pushes a frame for inner; it pops when inner returns
  console.log("  leave middle");
}
function outer(): void {
  console.log("enter outer");
  setTimeout(() => console.log("timer: outer returned long ago"), 0); // a task
  middle();
  console.log("leave outer");
}
outer();

function deeper(depth: number): number {
  return deeper(depth + 1); // no base case: frames pile up until the stack is full
}
try {
  deeper(0);
} catch (error) {
  // try/catch catches what the block throws (Section 1.1.3; full rules Chapter 1.7)
  console.log(String(error));
}
