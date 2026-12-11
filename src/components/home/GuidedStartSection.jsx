import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import uiPacks from '../../data/packsCatalog';
import { readableOn } from '../../lib/color';
import { encodePaletteParam, generateHarmonyPalette, parseAnyColor } from '../../lib/colorTools';

const GUIDE_KEY = 'cu-v4-guided';

const CHOICES = [
  { id: 'website', title: 'Website', hint: 'Editorial, marketing, or portfolio', q1Label: 'Mood', q1: ['calm', 'bold', 'playful', 'serious'], q2Label: 'Theme', q2: ['light', 'dark', 'both'] },
  { id: 'app', title: 'App', hint: 'Dashboard, SaaS, or mobile UI', q1Label: 'Mood', q1: ['calm', 'bold', 'playful', 'serious'], q2Label: 'Theme', q2: ['light', 'dark', 'both'] },
  { id: 'brand', title: 'Brand', hint: 'Start from one primary or build fresh', q1Label: 'Direction', q1: ['analogous', 'complementary', 'triadic'], q2Label: 'Seed', q2: ['Use #2F45D9', 'Use #E63946', 'I have none'] },
  { id: 'deck', title: 'Slide deck', hint: 'High-contrast presentation slides', q1Label: 'Background', q1: ['light', 'dark'], q2Label: 'Accents', q2: ['1 accent', '2 accents', '3 accents'] },
  { id: 'room', title: 'Room or home', hint: 'Living, bedroom, kitchen, pooja, office', q1Label: 'Room', q1: ['living', 'bedroom', 'kitchen', 'pooja room', 'kids', 'office'], q2Label: 'Mood', q2: ['warm', 'calm', 'festive'] },
  { id: 'social', title: 'Social post', hint: 'Bold text on saturated backgrounds', q1Label: 'Contrast', q1: ['bright', 'muted'], q2Label: 'Layout', q2: ['poster', 'carousel'] },
];

export function GuidedStartSection() {
  const [savedState, setSavedState] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(GUIDE_KEY) || 'null');
    } catch {
      return null;
    }
  });
  const [activeId, setActiveId] = useState(savedState?.choice || null);
  const [ans1, setAns1] = useState(savedState?.ans1 || '');
  const [ans2, setAns2] = useState(savedState?.ans2 || '');
  const [brandHex, setBrandHex] = useState(savedState?.brandHex || '#2F45D9');

  const activeChoice = CHOICES.find((c) => c.id === activeId) || null;

  const persist = (choice, a1, a2, hex = brandHex) => {
    const next = { choice, ans1: a1, ans2: a2, brandHex: hex };
    setSavedState(next);
    try {
      localStorage.setItem(GUIDE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  };

  const selectChoice = (choice) => {
    setActiveId(choice.id);
    setAns1(choice.q1[0]);
    setAns2(choice.q2[0]);
    persist(choice.id, choice.q1[0], choice.q2[0]);
  };

  const recommendations = useMemo(() => {
    if (!activeChoice) return [];
    const offset = activeChoice.id.charCodeAt(0) + (ans1?.length || 0) * 7 + (ans2?.length || 0) * 13;
    return [0, 1, 2].map((i) => uiPacks[(offset + i * 29) % uiPacks.length]);
  }, [activeChoice, ans1, ans2]);

  const ownUrl = useMemo(() => {
    if (!activeChoice) return '/studio';
    if (activeChoice.id === 'brand' || activeChoice.id === 'social' || activeChoice.id === 'deck') {
      const cleanSeed = ans2 === 'Use #E63946' ? '#E63946' : ans2 === 'I have none' ? null : parseAnyColor(brandHex) || '#2F45D9';
      const pal = generateHarmonyPalette(activeChoice.id === 'brand' ? ans1 : 'vivid', cleanSeed);
      return `/generate?c=${encodePaletteParam(pal)}`;
    }
    return `/packs?q=${encodeURIComponent(ans1 || '')}`;
  }, [activeChoice, ans1, ans2, brandHex]);

  return (
    <section aria-label="What are you making" className="mx-auto w-full max-w-[1360px] space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-bold text-ink sm:text-4xl">What are you making?</h2>
          <p className="text-sm text-ink-muted">
            Pick a project type, answer two quick taps, and jump straight into filtered packs or Studio.
          </p>
        </div>
        {savedState?.choice && (
          <button
            type="button"
            onClick={() => {
              setActiveId(savedState.choice);
              setAns1(savedState.ans1);
              setAns2(savedState.ans2);
            }}
            className="rounded-chip border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:underline focus-ring"
          >
            Continue where you left off ({CHOICES.find((c) => c.id === savedState.choice)?.title})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CHOICES.map((c, idx) => {
          const sample = uiPacks[(idx * 17) % uiPacks.length];
          const selected = activeId === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => selectChoice(c)}
              aria-pressed={selected}
              className={`flex flex-col justify-between gap-3 rounded-card border p-5 text-left transition-colors focus-ring ${
                selected ? 'border-ink bg-surface-2' : 'border-line bg-surface hover:bg-surface-2/60'
              }`}
            >
              <div className="space-y-1">
                <h3 className="font-display text-xl font-bold text-ink">{c.title}</h3>
                <p className="text-xs text-ink-muted">{c.hint}</p>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded border border-line">
                <span className="flex-1" style={{ backgroundColor: sample.primary }} />
                <span className="flex-1" style={{ backgroundColor: sample.secondary }} />
                <span className="flex-1" style={{ backgroundColor: sample.accent }} />
                <span className="flex-1" style={{ backgroundColor: sample.neutral }} />
              </div>
            </button>
          );
        })}
      </div>

      {activeChoice && (
        <div className="space-y-5 rounded-card border border-line bg-surface p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{activeChoice.q1Label}</p>
              <div className="flex flex-wrap gap-1.5">
                {activeChoice.q1.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setAns1(opt);
                      persist(activeChoice.id, opt, ans2);
                    }}
                    aria-pressed={ans1 === opt}
                    className={`rounded-chip border px-3 py-1.5 text-xs font-medium capitalize focus-ring ${
                      ans1 === opt ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{activeChoice.q2Label}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {activeChoice.q2.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setAns2(opt);
                      persist(activeChoice.id, ans1, opt);
                    }}
                    aria-pressed={ans2 === opt}
                    className={`rounded-chip border px-3 py-1.5 text-xs font-medium capitalize focus-ring ${
                      ans2 === opt ? 'border-ink bg-ink text-bg' : 'border-line bg-surface-2 text-ink'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
                {activeChoice.id === 'brand' && (
                  <input
                    type="text"
                    value={brandHex}
                    onChange={(e) => {
                      setBrandHex(e.target.value);
                      persist(activeChoice.id, ans1, ans2, e.target.value);
                    }}
                    aria-label="Brand seed hex"
                    className="h-8 w-28 rounded border border-line bg-surface px-2 font-mono text-xs text-ink focus-ring"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3 border-t border-line pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Recommended starting points</p>
              <Link to={ownUrl} className="rounded-control bg-ink px-4 py-1.5 text-xs font-semibold text-bg focus-ring">
                Make my own
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {recommendations.map((pack) => (
                <Link
                  key={pack.slug}
                  to={`/studio?pack=${pack.slug}`}
                  className="flex items-center justify-between rounded-control border border-line bg-surface-2 p-3.5 hover:underline focus-ring"
                >
                  <div>
                    <p className="font-display text-base font-bold text-ink">{pack.name}</p>
                    <p className="font-mono text-xs text-ink-muted">{pack.primary}</p>
                  </div>
                  <span
                    className="rounded-chip px-2.5 py-1 font-mono text-xs font-semibold"
                    style={{ backgroundColor: pack.primary, color: readableOn(pack.primary) }}
                  >
                    Open
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
