// file: examples/1.5/quiz/q4-map-set.mts
const stock = new Map([["MUG", 3], ["PEN", 5]]);
stock.set("MUG", 0); // a key that is already there
const tags = new Set(["new", "sale"]);
tags.delete("new");
tags.add("new");
console.log([...stock.keys()], [...tags]);
console.log(new Set([1, "1", 1]).size);

const tierByCustomer = new Map([[{ id: "C-1" }, "gold"]]);
console.log(tierByCustomer.get({ id: "C-1" })); // a new object with the same id
