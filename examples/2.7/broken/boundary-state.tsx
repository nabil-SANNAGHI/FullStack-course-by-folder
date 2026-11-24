// file: examples/2.7/broken/boundary-state.tsx
// Broken on purpose: the state type forgets that "no error yet" is a valid state.
import { Component, type ReactNode } from "react";

type State = { error: Error };

export class Boundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render(): ReactNode {
    return this.state.error ? <p>Something went wrong.</p> : this.props.children;
  }
}
