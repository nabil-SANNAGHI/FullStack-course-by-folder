// file: examples/2.1/quiz/q1-element.tsx
function Greeting({ name }: { name: string }) {
  return <p>Hello, {name}</p>;
}

const element = <Greeting name="Ada" />;
console.log(typeof element.type, element.props);
