import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { contrastRatio, deriveRoles, findNearestPassingLightness, oklabDistance } from '../lib/color';
import { useAppStore } from '../store/useAppStore';

export default function DoctorPage({ embedded = false }) {
  const { copyPlainText } = useAppStore();
  const [rawInput, setRawInput] = useState('#2F45D9, #344AE0, #E63946, #F8FAFC, #94A3B8');

  const extracted = useMemo(() => {
    const matches = rawInput.match(/#[0-9a-fA-F]{6}\b/g) || [];
    return [...new Set(matches.map((m) => m.toUpperCase()))];
  }, [rawInput]);

  const report = useMemo(() => {
    const tooClose = [];
    for (let i = 0; i < extracted.length; i += 1) {
      for (let j = i + 1; j < extracted.length; j += 1) {
        const d = oklabDistance(extracted[i], extracted[j]);
        if (d < 0.06) tooClose.push({ a: extracted[i], b: extracted[j], dist: d.toFixed(3) });
      }
    }

    const failingPairs = [];
    for (const fg of extracted) {
      const ratio = contrastRatio(fg, '#FFFFFF');
      if (ratio < 4.5 && contrastRatio(fg, '#0C0C10') < 4.5) {
        failingPairs.push({ fg, ratio: ratio.toFixed(2), fixed: findNearestPassingLightness(fg, '#FFFFFF', 4.5) });
      }
    }

    const fixedPrimary = extracted[0] || '#2F45D9';
    const roles = deriveRoles(fixedPrimary);
    return { tooClose, failingPairs, roles };
  }, [extracted]);

  const applyAllFixes = () => {
    const r = report.roles;
    setRawInput([r.primary, r.secondary, r.accent, r.neutral, r.success, r.warning, r.error, r.info].join(', '));
  };

  const HeadingTag = embedded ? 'h2' : 'h1';
  return (
    <div className={embedded ? 'space-y-3' : 'mx-auto w-full max-w-[1440px] space-y-3 px-3 py-3 sm:px-5'}>
      <header className="space-y-1 rounded-card border border-line bg-surface p-4">
        <HeadingTag className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
          Palette doctor
        </HeadingTag>
        <p className="text-sm text-ink-muted">
          Paste hex values or a CSS block to detect near-duplicates, contrast failures, and missing semantic roles.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-card border border-line bg-surface p-5 lg:col-span-5">
          <label className="block space-y-2 text-xs font-semibold text-ink">
            <span>Input hexes or CSS</span>
            <textarea
              rows={6}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              className="w-full rounded-control border border-line bg-surface-2 p-3 font-mono text-xs text-ink focus-ring"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={applyAllFixes}
              className="btn-motion rounded-control bg-ink px-4 py-2 text-xs font-semibold text-bg focus-ring"
            >
              Fix &amp; fill semantic roles
            </button>
            <button
              type="button"
              onClick={() => copyPlainText({ text: JSON.stringify(report.roles, null, 2), label: 'Fixed JSON' })}
              className="rounded-control border border-line bg-surface-2 px-4 py-2 text-xs font-semibold text-ink focus-ring"
            >
              Copy fixed JSON
            </button>
            <Link
              to={`/studio?p=${report.roles.primary.slice(1)}`}
              className="rounded-control border border-line px-4 py-2 text-xs font-semibold text-ink focus-ring"
            >
              Open in Studio
            </Link>
          </div>
        </section>

        <section className="space-y-4 rounded-card border border-line bg-surface p-5 lg:col-span-7">
          <div className="space-y-2">
            <h2 className="font-display text-xl font-bold text-ink">
              Detected colors ({extracted.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              {extracted.map((hex) => (
                <span key={hex} className="inline-flex items-center gap-1.5 rounded-chip border border-line bg-surface-2 px-2.5 py-1 font-mono text-xs text-ink">
                  <span className="h-3.5 w-3.5 rounded border border-line" style={{ backgroundColor: hex }} />
                  {hex}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-line pt-4 text-xs">
            <p className="font-semibold text-ink">
              Too-similar colors (&lt; 0.06 OKLab): {report.tooClose.length}
            </p>
            {report.tooClose.map((pair) => (
              <p key={`${pair.a}-${pair.b}`} className="font-mono text-ink-muted">
                {pair.a} and {pair.b} (distance {pair.dist})
              </p>
            ))}
            <p className="pt-2 font-semibold text-ink">
              Failing pairs on both light &amp; dark: {report.failingPairs.length}
            </p>
            {report.failingPairs.map((item) => (
              <p key={item.fg} className="font-mono text-ink-muted">
                {item.fg} ({item.ratio}:1) -&gt; suggested {item.fixed}
              </p>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
