// file: examples/2.2/broken/key-as-prop.tsx
type CartRowProps = { name: string };

// Broken: key is consumed by React and never reaches the component's props.
function CartRow(props: CartRowProps) {
  return <li data-id={props.key}>{props.name}</li>;
}

export const row = <CartRow key="p-mug" name="Mug" />;
