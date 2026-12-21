import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button, EmptyState } from "@openmodmail/ui";
import { AlertTriangle } from "lucide-react";

interface State {
  error: Error | null;
}

/** Catches render errors in a subtree. `resetKey` changes (e.g. the route) clear the error. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Unhandled UI error", error, info.componentStack);
  }

  override componentDidUpdate(prev: { resetKey?: string }): void {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  override render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <EmptyState
        tone="danger"
        icon={<AlertTriangle size={20} />}
        title="Something went wrong"
        description={this.state.error.message}
        action={<Button onClick={() => this.setState({ error: null })}>Try again</Button>}
      />
    );
  }
}
