type Cat = { kind: "cat" };
type Dog = { kind: "dog" };
const pet: Cat & Dog = { kind: "cat" };
console.log(pet);
