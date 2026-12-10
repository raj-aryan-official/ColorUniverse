import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex w-full max-w-[1360px] flex-col items-start gap-6 px-4 py-24 sm:px-6 lg:px-8">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ink-muted">404</p>
      <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
        Page not found
      </h1>
      <p className="max-w-md text-base text-ink-muted">
        The route you requested does not exist. Return to the OKLCH color space or browse the family catalog.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          to="/"
          className="btn-motion rounded-control bg-ink px-5 py-2.5 text-sm font-semibold text-bg focus-ring"
        >
          Back to home
        </Link>
        <Link
          to="/colors"
          className="btn-motion rounded-control border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink focus-ring"
        >
          Browse colors
        </Link>
      </div>
    </section>
  );
}
