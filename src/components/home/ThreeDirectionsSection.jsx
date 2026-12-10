import { Reveal } from '../MotionPrimitives';

const HUE_DOTS = ['#E63946', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#A855F7'];
const CHROMA_DOTS = ['#E5E7EB', '#CBD5E1', '#93C5FD', '#60A5FA', '#3B82F6', '#2F45D9'];
const LIGHT_BARS = ['#EFF6FF', '#BFDBFE', '#93C5FD', '#3B82F6', '#1D4ED8', '#172554'];

export function ThreeDirectionsSection() {
  return (
    <section className="mx-auto w-full max-w-[1360px] px-4 py-20 sm:px-6 lg:px-8">
      <Reveal>
        <div className="mb-10 max-w-2xl space-y-2">
          <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Read the space in three directions
          </h2>
          <p className="text-sm text-ink-muted sm:text-base">
            Every sphere sits at exact cylindrical coordinates in OKLCH perceptual color space.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* 1. Hue: rotating ring of six dots */}
          <div className="flex flex-col justify-between gap-6 rounded-card border border-line bg-surface p-6">
            <div className="flex h-36 items-center justify-center rounded-control border border-line bg-surface-2">
              <div className="diagram-hue-ring relative h-20 w-20" aria-hidden="true">
                {HUE_DOTS.map((hex, i) => {
                  const angle = (i / 6) * Math.PI * 2;
                  const x = 50 + Math.cos(angle) * 38;
                  const y = 50 + Math.sin(angle) * 38;
                  return (
                    <span
                      key={hex}
                      className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line"
                      style={{ left: `${x}%`, top: `${y}%`, backgroundColor: hex }}
                    />
                  );
                })}
              </div>
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-xl font-semibold text-ink">1. Angle is Hue</h3>
              <p className="text-sm text-ink-muted">
                Walk around the center axis from red through orange, yellow, green, blue, and violet back to rose.
              </p>
            </div>
          </div>

          {/* 2. Chroma: six dots with growing saturation pulsing */}
          <div className="flex flex-col justify-between gap-6 rounded-card border border-line bg-surface p-6">
            <div className="flex h-36 items-center justify-center gap-3 rounded-control border border-line bg-surface-2 px-4">
              {CHROMA_DOTS.map((hex, i) => (
                <span
                  key={hex}
                  aria-hidden="true"
                  className="diagram-chroma-dot rounded-full border border-line"
                  style={{
                    width: `${12 + i * 3}px`,
                    height: `${12 + i * 3}px`,
                    backgroundColor: hex,
                    animationDelay: `${i * 180}ms`,
                  }}
                />
              ))}
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-xl font-semibold text-ink">2. Radius is Chroma</h3>
              <p className="text-sm text-ink-muted">
                Greys sit near the core axis. Distance outward increases purity without shifting perceived lightness.
              </p>
            </div>
          </div>

          {/* 3. Lightness: six stacked bars sliding */}
          <div className="flex flex-col justify-between gap-6 rounded-card border border-line bg-surface p-6">
            <div className="flex h-36 flex-col justify-center gap-1.5 rounded-control border border-line bg-surface-2 px-8">
              {LIGHT_BARS.map((hex, i) => (
                <span
                  key={hex}
                  aria-hidden="true"
                  className="diagram-light-bar block h-2.5 w-full rounded-sm border border-line"
                  style={{
                    backgroundColor: hex,
                    animationDelay: `${i * 220}ms`,
                  }}
                />
              ))}
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-xl font-semibold text-ink">3. Height is Lightness</h3>
              <p className="text-sm text-ink-muted">
                Dark shades settle near the floor while pale tints rise toward the top, so horizontal slices share contrast weight.
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
