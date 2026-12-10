// file: examples/1.12/configs/types-default/use.mts
// Section 1.12.12: fails to compile (TS2591) because @types/node is not listed.
console.log(process.argv.length > 0);
