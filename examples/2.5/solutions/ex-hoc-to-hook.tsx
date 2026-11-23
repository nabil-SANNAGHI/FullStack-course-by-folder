// file: examples/2.5/solutions/ex-hoc-to-hook.tsx
import { createContext, use, type ComponentType, type ReactNode } from "react";

export type User = { name: string; role: "admin" | "clerk" };
const UserContext = createContext<User | null>(null); // private

export function CurrentUserProvider({ user, children }: {
  user: User;
  children: ReactNode;
}) {
  return <UserContext value={user}>{children}</UserContext>;
}

// After: the hook. It fails fast outside the provider and narrows to User.
export function useCurrentUser(): User {
  const user = use(UserContext);
  if (user === null) {
    throw new Error("useCurrentUser must be used inside <CurrentUserProvider>");
  }
  return user;
}

// Before: the HOC injects `user`; it now calls the hook, so both versions share it.
function withCurrentUser<P extends { user: User }>(Component: ComponentType<P>) {
  function WithCurrentUser(props: Omit<P, "user">) {
    const all = { ...props, user: useCurrentUser() } as P;
    return <Component {...all} />;
  }
  return WithCurrentUser;
}

type DeleteProps = { orderId: string };

const BeforeGreeting = withCurrentUser(({ user }: { user: User }) => (
  <p>Hi {user.name}</p>
));
const BeforeBadge = withCurrentUser(({ user }: { user: User }) => (
  <span>{user.role}</span>
));
const BeforeDelete = withCurrentUser(
  ({ user, orderId }: DeleteProps & { user: User }) => (
    <button disabled={user.role !== "admin"}>Delete {orderId}</button>
  ),
);

// After: the same three components read the user themselves.
function AfterGreeting() {
  return <p>Hi {useCurrentUser().name}</p>;
}
function AfterBadge() {
  return <span>{useCurrentUser().role}</span>;
}
function AfterDelete({ orderId }: DeleteProps) {
  const user = useCurrentUser();
  return <button disabled={user.role !== "admin"}>Delete {orderId}</button>;
}

export const Before = {
  Greeting: BeforeGreeting,
  Badge: BeforeBadge,
  Delete: BeforeDelete,
};
export const After = { Greeting: AfterGreeting, Badge: AfterBadge, Delete: AfterDelete };
