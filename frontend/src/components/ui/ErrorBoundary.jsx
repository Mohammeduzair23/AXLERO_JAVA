import { Component } from 'react';
import StateMessage from './StateMessage';

/**
 * Catches errors thrown while rendering its children and shows a message instead of a blank page.
 * It clears itself when `resetKey` changes (the shell passes the current path, so navigating away recovers).
 */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Render error:', error, info.componentStack);
  }

  componentDidUpdate(previous) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <StateMessage
        tone="error"
        title="Something went wrong"
        text="This page hit an unexpected error. Try again, or go back to your workspaces."
        actionLabel="Try again"
        onAction={() => this.setState({ failed: false })}
      />
    );
  }
}