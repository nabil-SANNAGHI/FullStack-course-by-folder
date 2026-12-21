// file: examples/4.5/env.mts
// process.env stores strings only: what do other values become?
const env = process.env as Record<string, unknown>;
env.A = "1";
env.B = 2;
env.C = undefined;
env.D = null;
env.E = "";
for (const name of ["A", "B", "C", "D", "E"]) {
  console.log(name, typeof env[name], JSON.stringify(env[name]), name in env);
}
delete env.C;
console.log("after delete C:", "C" in env, "| DEBUG=0 is truthy:", Boolean("0"));
const copy = { ...process.env };
const plain = Object.getPrototypeOf(copy) === Object.prototype;
console.log("spread is a plain object:", plain);
