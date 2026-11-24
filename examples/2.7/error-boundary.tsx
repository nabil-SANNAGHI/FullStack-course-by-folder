// file: examples/2.7/error-boundary.tsx
// Chapter 2.7's reusable error boundary. React 19.3 has no function-component form, so
// it is a class. `fallback` receives the error and a `reset` that renders the children
// again; `onReset` runs first (for example TanStack Query's reset). To reset from
// outside, give the boundary a new `key` (Section 2.2.5).
import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = {
  fallback: (error: Error, reset: () => void) => ReactNode;
  onReset?: () => void;
  onError?: (error: Error, info: ErrorInfo) => void; // logging; called after commit
  children: ReactNode;
};
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  // Render phase: turn the thrown value into state that selects the fallback.
  static getDerivedStateFromError(thrown: unknown): State {
    return { error: thrown instanceof Error ? thrown : new Error(String(thrown)) };
  }

  // Commit phase: a place for side effects such as logging.
  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  reset = (): void => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    if (error === null) return this.props.children;
    return this.props.fallback(error, this.reset);
  }
}
