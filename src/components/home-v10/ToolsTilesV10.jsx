import { Link } from 'react-router-dom';
import { contrastRatio, lerpOklchHex, readableOn } from '../../lib/color';
import { simulateCvdHex } from '../../lib/colorTools';
import { useAppStore } from '../../store/useAppStore';

export function ToolsTilesV10() {
  const { sitePrimary, siteColor } = useAppStore();
  const ratio = contrastRatio(sitePrimary, '#FFFFFF');
  const cvdHex = simulateCvdHex(sitePrimary, 'deuteranopia');
  const gradMid = lerpOklchHex(sitePrimary, siteColor.roles.accent, 0.5);

  return (
    <section aria-label="Browser color tools" className="mx-auto w-full max-w-[1280px] space-y-5 px-4 lg:px-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium tracking-[-0.03em] text-ink">
            Tools that earn their place
          </h2>
          <p className="text-base text-ink-muted">
            Everything runs in your browser. Nothing is uploaded.
          </p>
        </div>
        <Link to="/tools" className="font-mono text-xs font-semibold text-ink underline underline-offset-4 focus-ring rounded">
          All 8 tools
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/tools/contrast"
          className="flex flex-col justify-between gap-4 rounded-[16px] border border-line bg-surface p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--p)] focus-ring"
        >
          <div className="space-y-1">
            <h3 className="font-display text-[22px] font-medium text-ink">Contrast checker</h3>
            <p className="text-xs text-ink-muted">Primary on white tested live.</p>
          </div>
          <div className="flex items-center justify-between rounded-control border border-line bg-white p-3" style={{ color: contrastRatio(sitePrimary, '#FFFFFF') >= 4.5 ? sitePrimary : '#14130F' }}>
            <span className="font-mono text-sm font-bold">{ratio.toFixed(2)}:1</span>
            <span className="font-mono text-xs">{ratio >= 4.5 ? 'AA Pass' : 'AA Fail'}</span>
          </div>
        </Link>

        <Link
          to="/tools/image"
          className="flex flex-col justify-between gap-4 rounded-[16px] border border-line bg-surface p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--p)] focus-ring"
        >
          <div className="space-y-1">
            <h3 className="font-display text-[22px] font-medium text-ink">Palette from image</h3>
            <p className="text-xs text-ink-muted">Drop a photo, extract 5 to 8 colors.</p>
          </div>
          <div className="grid h-11 grid-cols-5 gap-1">
            {['#E63946', '#F4A261', '#E9C46A', '#2A9D8F', sitePrimary].map((hex, i) => (
              <span key={i} className="rounded-[6px] border border-line" style={{ backgroundColor: hex }} />
            ))}
          </div>
        </Link>

        <Link
          to="/tools/gradient"
          className="flex flex-col justify-between gap-4 rounded-[16px] border border-line bg-surface p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--p)] focus-ring"
        >
          <div className="space-y-1">
            <h3 className="font-display text-[22px] font-medium text-ink">Gradient builder</h3>
            <p className="text-xs text-ink-muted">OKLCH stops without grey midpoints.</p>
          </div>
          <div
            className="h-11 rounded-control border border-line"
            style={{ background: `linear-gradient(90deg, ${sitePrimary}, ${gradMid}, ${siteColor.roles.accent})` }}
          />
        </Link>

        <Link
          to="/tools/cvd"
          className="flex flex-col justify-between gap-4 rounded-[16px] border border-line bg-surface p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--p)] focus-ring"
        >
          <div className="space-y-1">
            <h3 className="font-display text-[22px] font-medium text-ink">Color blindness</h3>
            <p className="text-xs text-ink-muted">Original beside deuteranopia.</p>
          </div>
          <div className="grid h-11 grid-cols-2 gap-1.5">
            <span className="flex items-center justify-center rounded-[6px] border border-line font-mono text-xs" style={{ backgroundColor: sitePrimary, color: readableOn(sitePrimary) }}>
              Original
            </span>
            <span className="flex items-center justify-center rounded-[6px] border border-line font-mono text-xs" style={{ backgroundColor: cvdHex, color: readableOn(cvdHex) }}>
              Deuter
            </span>
          </div>
        </Link>
      </div>

      <p className="font-mono text-xs text-ink-muted">
        Also in Tools:{' '}
        <Link to="/tools/generate" className="underline hover:text-ink">Generator</Link>,{' '}
        <Link to="/tools/shades" className="underline hover:text-ink">Shades & tints</Link>,{' '}
        <Link to="/tools/convert" className="underline hover:text-ink">Converter</Link>,{' '}
        <Link to="/tools/compare" className="underline hover:text-ink">Compare two colors</Link>.
      </p>
    </section>
  );
}
