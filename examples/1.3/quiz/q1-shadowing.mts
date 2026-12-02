// file: examples/1.3/quiz/q1-shadowing.mts
interface Rule {
  label?: string; // optional, so `delete` is allowed
}

const defaults = { label: "standard" };
const express: Rule = Object.create(defaults); // its prototype is defaults

console.log(express.label, Object.keys(express));
express.label = "express";
console.log(express.label, defaults.label, Object.keys(express));
delete express.label;
console.log(express.label, Object.hasOwn(express, "label"));
