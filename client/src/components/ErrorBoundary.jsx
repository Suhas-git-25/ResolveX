import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Unhandled UI error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-boundary-page" role="alert">
          <div className="auth-card">
            <div className="eyebrow"><span />RESOLVEX</div>
            <h1>Something went wrong</h1>
            <p>An unexpected display error occurred. Refresh the page or return to the home view.</p>
            <div className="form-actions">
              <button type="button" className="button button-dark" onClick={() => window.location.reload()}>
                Reload page
              </button>
              <a className="button button-outline" href="/">Back to home</a>
            </div>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
