// file: examples/2.5/broken/generic-select-option.tsx
import type { ReactNode } from "react";
import { createSelect } from "../generic-select.tsx";

type Status = "pending" | "paid" | "shipped";

// Static properties: Option cannot see the T that a <Select> element uses.
function Select<T>(props: { value: T; select: (value: T) => void; children: ReactNode }) {
  return <nav>{props.children}</nav>;
}
Select.Option = function Option(props: { value: unknown; children: ReactNode }) {
  return <button>{props.children}</button>;
};

const select = (status: Status) => console.log(status);
export const loose = (
  <Select value={"paid" as Status} select={select}>
    <Select.Option value={42}>Wrong</Select.Option>
  </Select>
);

// The factory's parts share T = Status, so the same mistake is a compile error.
const StatusSelect = createSelect<Status>();
export const strict = (
  <StatusSelect.Select value="paid" select={select}>
    <StatusSelect.Option value={42}>Wrong</StatusSelect.Option>
  </StatusSelect.Select>
);
