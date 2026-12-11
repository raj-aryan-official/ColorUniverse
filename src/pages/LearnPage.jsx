import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { anchoredScale, contrastRatio, oklchToHex, readableOn } from '../lib/color';

const TOPICS = [
  {
    slug: 'hue-chroma-lightness',
    title: 'Hue, chroma, and lightness',
    summary:
      'Every perceptual color is defined by three independent coordinates: Hue (0 to 360 degrees around the wheel), Chroma (colorfulness from neutral grey outward), and Lightness (perceived brightness from 0% ink to 100% white). Unlike HSL, shifting Hue in OKLCH preserves perceived brightness.',
    toolTo: '/space',
    toolLabel: 'Explore in 3D Space',
  },
  {
    slug: 'why-oklch',
    title: 'Why OKLCH beats RGB and HSL',
    summary:
      'In HSL, yellow at 50% lightness looks far brighter than blue at 50% lightness. OKLCH aligns mathematical lightness with human vision so your 500-step primary and 700-step hover state stay predictable across every hue.',
    toolTo: '/convert',
    toolLabel: 'Open Converter',
  },
  {
    slug: 'contrast-accessibility',
    title: 'Contrast and accessibility',
    summary:
      'WCAG AA requires 4.5:1 contrast for body copy and 3:1 for large text and UI borders. APCA adds polarity-aware Lc scores for dark and light surfaces. Fixing contrast in OKLCH only moves lightness L while preserving your hue identity.',
    toolTo: '/contrast',
    toolLabel: 'Open Contrast Checker',
  },
  {
    slug: 'sixty-thirty-ten',
    title: 'The 60-30-10 UI rule',
    summary:
      'Balanced interfaces give 60% of visual area to tinted neutral surfaces, 30% to supporting structural containers and secondary controls, and 10% to your primary and accent call-to-action elements.',
    toolTo: '/studio',
    toolLabel: 'Open Palette Studio',
  },
  {
    slug: 'building-a-scale',
    title: 'Building an 11-step scale',
    summary:
      'Anchoring a scale keeps your exact brand hex intact at its natural lightness slot (from 50 to 950) instead of overwriting it, while spacing lighter tints and darker shades monotonically toward crisp readable surfaces.',
    toolTo: '/generate',
    toolLabel: 'Open Palette Generator',
  },
];

export default function LearnPage() {
  const { topic } = useParams();
  const active = TOPICS.find((t) => t.slug === topic) ?? TOPICS[0];
  const [hue, setHue] = useState(250);
  const [chroma, setChroma] = useState(0.16);
  const [lightness, setLightness] = useState(0.54);

  const previewHex = oklchToHex({ l: lightness, c: chroma, h: hue });
  const scale = anchoredScale(previewHex);
  const ratio = contrastRatio(readableOn(previewHex), previewHex).toFixed(2);

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-1.5 border-b border-line pb-6">
        <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          {active.title}
        </h1>
        <p className="text-sm text-ink-muted">
          Practical OKLCH guides with live diagrams and direct links to each tool.
        </p>
      </header>

      <nav aria-label="Learn topics" className="flex flex-wrap gap-2">
        {TOPICS.map((t) => (
          <Link
            key={t.slug}
            to={`/learn/${t.slug}`}
            className={`rounded-chip border px-3 py-1.5 text-xs font-semibold focus-ring ${
              t.slug === active.slug ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            {t.title}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <article className="space-y-5 rounded-card border border-line bg-surface p-6 lg:col-span-6">
          <h2 className="font-display text-2xl font-bold text-ink">{active.title}</h2>
          <p className="text-base leading-relaxed text-ink">{active.summary}</p>
          <div className="space-y-3 border-t border-line pt-4">
            <label className="block text-xs">
              <span className="font-medium text-ink">Hue: {hue}°</span>
              <input type="range" min={0} max={359} value={hue} onChange={(e) => setHue(Number(e.target.value))} className="w-full accent-[var(--cu-accent)]" />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-ink">Chroma: {chroma.toFixed(2)}</span>
              <input type="range" min={0.02} max={0.28} step={0.01} value={chroma} onChange={(e) => setChroma(Number(e.target.value))} className="w-full accent-[var(--cu-accent)]" />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-ink">Lightness: {Math.round(lightness * 100)}%</span>
              <input type="range" min={0.18} max={0.88} step={0.02} value={lightness} onChange={(e) => setLightness(Number(e.target.value))} className="w-full accent-[var(--cu-accent)]" />
            </label>
          </div>
          <Link
            to={active.toolTo}
            className="btn-motion inline-block rounded-control bg-ink px-4 py-2 text-xs font-semibold text-bg focus-ring"
          >
            {active.toolLabel}
          </Link>
        </article>

        <section className="space-y-4 rounded-card border border-line bg-surface p-6 lg:col-span-6">
          <div
            className="rounded-card border border-line p-6"
            style={{ backgroundColor: previewHex, color: readableOn(previewHex) }}
          >
            <p className="font-mono text-xs">Live diagram swatch · Contrast {ratio}:1</p>
            <p className="mt-2 font-display text-3xl font-bold">{previewHex}</p>
          </div>
          <div className="grid grid-cols-11 gap-1">
            {scale.map((s) => (
              <div
                key={s.step}
                className="flex h-14 items-end rounded border border-line p-1 font-mono text-xs"
                style={{ backgroundColor: s.hex, color: readableOn(s.hex) }}
              >
                {s.step}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
