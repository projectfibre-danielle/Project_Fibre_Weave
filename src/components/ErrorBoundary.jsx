import React from 'react';
import { Button } from '@/components/ui/button';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    if (typeof this.props.onError === 'function') {
      this.props.onError(error, info);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return typeof this.props.fallback === 'function'
          ? this.props.fallback({ error: this.state.error, reset: this.handleReset })
          : this.props.fallback;
      }
      return (
        <div className="manila-folder rounded-2xl border border-destructive/40 bg-card p-5 text-sm shadow-sm space-y-3">
          <p className="font-heading text-base text-foreground">
            {this.props.title || 'Something went wrong displaying this section.'}
          </p>
          <p className="font-body text-xs text-muted-foreground">
            {this.props.description || 'Your draft data is safe. Try resetting this view or refreshing the page.'}
          </p>
          <Button type="button" size="sm" variant="outline" className="rounded-full" onClick={this.handleReset}>
            Try again
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
