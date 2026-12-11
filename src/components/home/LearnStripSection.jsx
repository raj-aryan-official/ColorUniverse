import { Link } from 'react-router-dom';

const GUIDES = [
  {
    slug: 'hue-chroma-lightness',
    title: 'Hue, chroma, and lightness',
    desc: 'How three perceptual axes map every color without brightness surprises.',
  },
  {
    slug: 'contrast-accessibility',
    title: 'Contrast and accessibility',
    desc: 'Use WCAG ratios and APCA Lc to fix failing text with minimal lightness shift.',
  },
  {
    slug: 'building-a-scale',
    title: 'Building an 11-step scale',
    desc: 'Keep your chosen primary exact while spacing 50 to 950 tints and shades.',
  },
];

export function LearnStripSection() {
  return (
    <section aria-label="Learn color theory" className="mx-auto w-full max-w-[1360px] space-y-5 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">Learn the space</h2>
        <Link to="/learn" className="text-sm font-semibold text-ink underline focus-ring rounded">
          All guides
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {GUIDES.map((g) => (
          <Link
            key={g.slug}
            to={`/learn/${g.slug}`}
            className="rounded-card border border-line bg-surface p-5 transition-colors hover:bg-surface-2 focus-ring"
          >
            <h3 className="font-display text-xl font-bold text-ink">{g.title}</h3>
            <p className="mt-2 text-sm text-ink-muted">{g.desc}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
