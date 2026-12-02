// file: examples/1.6/timeout-zero.mts
let screen = "";
function show(text: string): void {
  screen = text;
  console.log(`show: ${text}`);
}
// The save is answered from a cache, so its promise already has its value.
function save(id: string): Promise<string> {
  return Promise.resolve(id);
}

function clickBroken(): void {
  // "Run it next", so the click finishes first: a zero-delay timer
  setTimeout(() => {
    show("saving A-1001...");
    console.log(`broken final screen: ${screen}`);
    clickFixed(); // start the fixed version once the broken one is done
  }, 0);
  save("A-1001").then((id) => show(`saved ${id}`));
}

function clickFixed(): void {
  show("saving A-1002..."); // synchronous: shown before the save can finish
  save("A-1002")
    .then((id) => show(`saved ${id}`)) // the follow-up is chained on the save
    .then(() => console.log(`fixed final screen: ${screen}`));
}

clickBroken();
