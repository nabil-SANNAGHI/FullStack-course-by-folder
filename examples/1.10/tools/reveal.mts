// file: examples/1.10/tools/reveal.mts
// reveal: print the type the compiler holds for the argument of every reveal(...) call.
// Usage: node examples/1.10/tools/reveal.mts <file.mts>
import path from "node:path";
import ts from "typescript"; // a CommonJS package: a default import (Section 1.8.5)

const file = process.argv[2];
if (file === undefined) throw new Error("usage: reveal.mts <file.mts>");

// Reuse the strict options of examples/tsconfig.json (reading a config file is
// Chapter 1.12's subject; here it only supplies the options).
const configPath = path.resolve("examples/tsconfig.json");
const read = ts.readConfigFile(configPath, ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, path.dirname(configPath));

const program = ts.createProgram([path.resolve(file)], parsed.options);
const checker = program.getTypeChecker();
const source = program.getSourceFile(path.resolve(file));
if (source === undefined) throw new Error(`cannot read ${file}`);

const visit = (node: ts.Node): void => {
  if (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === "reveal"
  ) {
    const argument = node.arguments[0];
    if (argument === undefined) throw new Error("reveal needs one argument");
    const type = checker.getTypeAtLocation(argument);
    const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    console.log(`line ${line}: ${argument.getText()}: ${checker.typeToString(type)}`);
  }
  ts.forEachChild(node, visit);
};
visit(source);
