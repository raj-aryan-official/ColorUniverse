import { Link } from 'react-router-dom';

const ITEMS = [
  {
    title: 'Find a color',
    desc: 'Search 634 unique OKLCH families by name or hex and copy in the format you use.',
    to: '/colors',
    cta: 'Browse colors',
    example: '#E63946 -> oklch(0.612 0.208 22)',
  },
  {
    title: 'Build a palette',
    desc: 'Generate harmony palettes, inspect 477 UI packs, or click any scale step in Studio.',
    to: '/generate',
    cta: 'Open generator',
    example: 'Primary + Secondary + Accent + Neutral',
  },
  {
    title: 'Check it works',
    desc: 'Verify WCAG 2.1 AA/AAA, APCA Lc, and color-blindness safety across light and dark modes.',
    to: '/contrast',
    cta: 'Check contrast',
    example: 'Fix 3.8:1 -> 4.54:1 in one click',
  },
  {
    title: 'Take it with you',
    desc: 'Export CSS variables, Tailwind v3/v4, JSON tokens, Android XML, or a 1080x1350 style guide.',
    to: '/studio',
    cta: 'Open studio',
    example: '--color-primary: #2F45D9;',
  },
];

export function FourThingsSection() {
  return (
    <section aria-label="Four things you can do" className="mx-auto w-full max-w-[1360px] space-y-5 px-4 py-12 sm:px-6 lg:px-8">
      <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">Four things you can do</h2>
      <div className="divide-y divide-line rounded-card border border-line bg-surface">
        {ITEMS.map((item) => (
          <div key={item.title} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h3 className="font-display text-xl font-bold text-ink">{item.title}</h3>
              <p className="text-sm text-ink-muted">{item.desc}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <code className="rounded-control border border-line bg-surface-2 px-3 py-1.5 font-mono text-xs text-ink">
                {item.example}
              </code>
              <Link
                to={item.to}
                className="btn-motion rounded-control border border-line bg-surface-2 px-4 py-2 text-xs font-semibold text-ink focus-ring"
              >
                {item.cta}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
