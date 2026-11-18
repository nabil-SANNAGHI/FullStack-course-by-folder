// file: examples/2.1/broken/props-readonly-assign.tsx
type BadgeProps = { label: string };

export function Badge(props: Readonly<BadgeProps>) {
  props.label = props.label.toUpperCase();
  return <span>{props.label}</span>;
}
