// file: examples/1.12/tools/reveal.mts
// reveal: print the type the compiler holds for the argument of every reveal(...) call,
// and for the type argument of every revealType<T>() call.
// Usage: node examples/1.12/tools/reveal.mts <file.mts>
import path from "node:path";
import ts from "typescript"; // a CommonJS package: a default import (Section 1.8.5)

const file = process.argv[2];
if (file === undefined) throw new Error("usage: reveal.mts <file.mts>");

// Reuse the strict options of examples/tsconfig.json: readConfigFile and
// parseJsonConfigFileContent do what `tsc -p` does to find its options (Section 1.12.2).
const configPath = path.resolve("examples/tsconfig.json");
const read = ts.readConfigFile(configPath, ts.sys.readFile);
const dir = path.dirname(configPath);
const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, dir);

const program = ts.createProgram([path.resolve(file)], parsed.options);
const checker = program.getTypeChecker();
const source = program.getSourceFile(path.resolve(file));
if (source === undefined) throw new Error(`cannot read ${file}`);

// InTypeAlias expands one level of type alias, so Partial<O> prints its properties.
const flags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias;

const visit = (node: ts.Node): void => {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
    const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    if (node.expression.text === "reveal") {
      const argument = node.arguments[0];
      if (argument === undefined) throw new Error("reveal needs one argument");
      const type = checker.getTypeAtLocation(argument);
      const text = checker.typeToString(type, undefined, flags);
      console.log(`line ${line}: ${argument.getText()}: ${text}`);
    } else if (node.expression.text === "revealType") {
      const typeNode = node.typeArguments?.[0];
      if (typeNode === undefined) throw new Error("revealType needs one type argument");
      const type = checker.getTypeFromTypeNode(typeNode);
      const text = checker.typeToString(type, undefined, flags);
      console.log(`line ${line}: ${typeNode.getText()} = ${text}`);
    }
  }
  ts.forEachChild(node, visit);
};
visit(source);
