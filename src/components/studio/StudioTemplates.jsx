import PropTypes from 'prop-types';

export function StudioTemplateSwitchView({ template, display }) {
  if (template === 'blog') {
    return (
      <article className="space-y-4">
        <span
          className="inline-block rounded-chip px-2.5 py-0.5 font-mono text-xs font-semibold"
          style={{ backgroundColor: 'var(--st-accent)', color: 'var(--st-accent-ink)' }}
        >
          Editorial
        </span>
        <h3 className="font-display text-3xl font-bold leading-tight" style={{ color: 'var(--st-text)' }}>
          Perceptual color scales in production interfaces
        </h3>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--st-muted)' }}>
          OKLCH keeps lightness uniform across hues so headings, body copy, and interactive chips maintain predictable contrast ratios on both light and dark surfaces.
        </p>
        <div className="rounded-control border p-4" style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-surface-2)' }}>
          <p className="font-mono text-xs" style={{ color: 'var(--st-text)' }}>
            Primary {display.primary} · Neutral {display.neutral}
          </p>
        </div>
      </article>
    );
  }

  if (template === 'shop') {
    return (
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="flex min-h-40 items-center justify-center rounded-card border p-6" style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-secondary)', color: 'var(--st-secondary-ink)' }}>
          <span className="font-display text-2xl font-bold">Studio Desk Lamp</span>
        </div>
        <div className="space-y-3">
          <span className="rounded-chip px-2 py-0.5 text-xs font-semibold" style={{ backgroundColor: 'var(--st-accent)', color: 'var(--st-accent-ink)' }}>In stock</span>
          <h3 className="font-display text-2xl font-bold" style={{ color: 'var(--st-text)' }}>Matte Ceramic Edition</h3>
          <p className="text-sm" style={{ color: 'var(--st-muted)' }}>Painted with your secondary surface, accent badge, and primary action color.</p>
          <button type="button" className="rounded-control px-4 py-2 text-xs font-semibold" style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-ink)' }}>
            Add to bag
          </button>
        </div>
      </div>
    );
  }

  if (template === 'docs') {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
        <nav className="space-y-1.5 border-r pr-3 text-xs sm:col-span-4" style={{ borderColor: 'var(--st-line)' }}>
          <p className="font-semibold" style={{ color: 'var(--st-primary)' }}>Getting started</p>
          <p style={{ color: 'var(--st-muted)' }}>Color tokens</p>
          <p style={{ color: 'var(--st-muted)' }}>Contrast matrix</p>
        </nav>
        <div className="space-y-3 sm:col-span-8">
          <h3 className="font-display text-xl font-bold" style={{ color: 'var(--st-text)' }}>Token Reference</h3>
          <pre className="rounded-control border p-3 font-mono text-xs" style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-surface-2)', color: 'var(--st-text)' }}>
            {`--primary: ${display.primary};\n--accent: ${display.accent};`}
          </pre>
        </div>
      </div>
    );
  }

  if (template === 'mobile') {
    return (
      <div className="mx-auto max-w-[300px] space-y-3 rounded-card border p-4" style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-surface-2)' }}>
        <div className="flex items-center justify-between">
          <span className="font-display text-base font-bold" style={{ color: 'var(--st-text)' }}>Today</span>
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: 'var(--st-accent)' }} />
        </div>
        <div className="rounded-control p-3" style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-ink)' }}>
          <p className="text-xs font-semibold">Active Workspace</p>
          <p className="font-mono text-xs">{display.primary}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded border p-2" style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-surface)' }}>Tasks</div>
          <div className="rounded border p-2" style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-surface)' }}>Notes</div>
        </div>
      </div>
    );
  }

  // Dashboard template
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          ['Active', '634', 'var(--st-primary)'],
          ['Passing AA', '98%', 'var(--st-success)'],
          ['Packs', '477', 'var(--st-accent)'],
        ].map(([lbl, val, dot]) => (
          <div key={lbl} className="rounded-control border p-3" style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-surface-2)' }}>
            <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--st-muted)' }}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: dot }} />
              <span>{lbl}</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold" style={{ color: 'var(--st-text)' }}>{val}</p>
          </div>
        ))}
      </div>
      <div className="h-16 rounded-control border p-3 font-mono text-xs" style={{ borderColor: 'var(--st-line)', backgroundColor: 'var(--st-surface-2)', color: 'var(--st-text)' }}>
        Primary {display.primary} · Secondary {display.secondary} · Accent {display.accent}
      </div>
    </div>
  );
}

StudioTemplateSwitchView.propTypes = {
  template: PropTypes.string.isRequired,
  display: PropTypes.object.isRequired,
};
