import { Link } from 'react-router-dom';

const FALLING_CHIPS = [
  { hex: '#E63946', name: 'Red', slug: 'red' },
  { hex: '#EA580C', name: 'Tangerine', slug: 'tangerine' },
  { hex: '#2F45D9', name: 'Cobalt', slug: 'cobalt' },
  { hex: '#0D9488', name: 'Teal', slug: 'teal' },
  { hex: '#9333EA', name: 'Violet', slug: 'violet' },
];

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex w-full max-w-[1360px] flex-col items-start gap-6 px-4 py-20 sm:px-6 lg:px-8">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ink-muted">404</p>
      <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
        Page not found
      </h1>
      <p className="max-w-md text-base text-ink-muted">
        The route you requested does not exist. Return to the OKLCH color space or pick one of these color families.
      </p>
      <div className="flex flex-wrap gap-2">
        {FALLING_CHIPS.map((c, idx) => (
          <Link
            key={c.slug}
            to={`/colors/${c.slug}`}
            className="btn-motion rounded-chip border border-line px-3 py-1.5 font-mono text-xs font-semibold text-white focus-ring"
            style={{ backgroundColor: c.hex, transform: `rotate(${(idx - 2) * 3}deg)` }}
          >
            {c.name} {c.hex}
          </Link>
        ))}
      </div>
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
