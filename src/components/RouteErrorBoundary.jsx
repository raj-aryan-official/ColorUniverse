import { Component } from 'react';
import PropTypes from 'prop-types';
import { RouteSkeletonForPath } from './RouteSkeletons';

export class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.pathname !== this.props.pathname && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative">
          <div className="opacity-45 pointer-events-none">
            <RouteSkeletonForPath pathname={this.props.pathname} />
          </div>
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="flex flex-col items-center gap-4 rounded-[16px] border border-line bg-surface p-6 text-center shadow-sm">
              <p className="text-base font-medium text-ink">This page did not load.</p>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onRetry?.();
                }}
                className="min-h-11 rounded-chip px-5 text-sm font-semibold focus-ring"
                style={{ backgroundColor: 'var(--p)', color: 'var(--p-ink)' }}
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

RouteErrorBoundary.propTypes = {
  pathname: PropTypes.string.isRequired,
  onRetry: PropTypes.func,
  children: PropTypes.node.isRequired,
};
