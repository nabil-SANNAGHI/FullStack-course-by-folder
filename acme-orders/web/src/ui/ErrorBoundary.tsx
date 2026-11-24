// file: acme-orders/web/src/ui/ErrorBoundary.tsx
// The app's error boundary (Section 2.7.3). React 19.3 has no function-component form,
// so it is a class. `fallback` gets the error and a `reset` that renders the children
// again; `onReset` runs first (TanStack Query's reset goes there).
import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

type Props = {
  fallback: (error: Error, reset: () => void) => ReactNode;
  onReset?: () => void;
  onError?: (error: Error, info: ErrorInfo) => void; // after commit; logging only
  children: ReactNode;
};
type State = { error: Error | null };

// The default log. A real app sends the error to its monitoring service instead.
const logToConsole = (error: Error, info: ErrorInfo) =>
  console.error(error, info.componentStack);

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  // Render phase: the thrown value becomes the state that selects the fallback.
  static getDerivedStateFromError(thrown: unknown): State {
    return { error: thrown instanceof Error ? thrown : new Error(String(thrown)) };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    (this.props.onError ?? logToConsole)(error, info);
  }

  reset = (): void => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    return error === null ? this.props.children : this.props.fallback(error, this.reset);
  }
}
