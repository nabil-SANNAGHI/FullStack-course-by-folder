// file: examples/1.12/broken/lib-missing/lib-missing.mts
// Section 1.12.3: the lib list decides which built-in names the compiler knows.
const rows = await Array.fromAsync([1, 2, 3]);
console.log(rows, document.title);
