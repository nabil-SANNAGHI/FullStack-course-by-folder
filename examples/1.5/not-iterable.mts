// file: examples/1.5/not-iterable.mts
const parsed = JSON.parse('{"placed":2,"draft":1}'); // any (Section 1.3.3)
try {
  for (const entry of parsed) console.log(entry); // tsc cannot check an any value
} catch (error) {
  console.log(String(error));
}

// fix: ask for an array of the object's [key, value] pairs (Section 1.5.3)
for (const [status, count] of Object.entries(parsed)) console.log(status, count);
console.log(Object.values(parsed)); // or only the values
