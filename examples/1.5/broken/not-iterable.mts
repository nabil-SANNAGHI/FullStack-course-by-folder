// file: examples/1.5/broken/not-iterable.mts
const counts = { placed: 2, draft: 1 };
for (const entry of counts) console.log(entry); // a plain object, not an iterable
