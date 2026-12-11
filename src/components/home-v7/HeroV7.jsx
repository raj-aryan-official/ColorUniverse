import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';
import familiesCatalog from '../../data/familiesCatalog';
import UI_PACKS from '../../data/packsCatalog';
import { useAppStore } from '../../store/useAppStore';
import { ReededGlassHeroShader } from './ReededGlassHeroShader';

const FAMILIES = familiesCatalog.families;

export function HeroV7({ primaryHex }) {
  const { theme } = useAppStore();

  return (
    <section
      aria-label="Hero"
      className="relative overflow-hidden border-b border-line"
      style={{ minHeight: 'min(86svh, 760px)' }}
    >
      <ReededGlassHeroShader primaryHex={primaryHex} theme={theme} />
      <div aria-hidden="true" className="hairline-grid-bg pointer-events-none absolute inset-0" />

      <div className="relative z-10 mx-auto flex min-h-[min(86svh,760px)] w-full max-w-[1440px] flex-col justify-between px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <p className="inline-flex w-fit items-center rounded-chip border border-line bg-surface px-3 py-1 font-mono text-xs uppercase tracking-[0.08em] text-ink">
          {FAMILIES.length} colors / {UI_PACKS.length} UI packs
        </p>

        <div className="my-auto max-w-4xl space-y-5 py-6">
          <h1
            className="py-1 font-display font-medium tracking-[-0.03em] text-ink text-balance"
            style={{ fontSize: 'clamp(2.6rem, 7.2vw, 6.2rem)', lineHeight: 1.14 }}
          >
            Find the color. Build the palette. Ship it.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-ink sm:text-lg">
            OKLCH color scales, contrast-checked UI packs, and a live studio tuned to your active primary.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/colors"
              className="focus-blinds-btn inline-flex min-h-12 items-center justify-center rounded-chip bg-ink px-6 text-sm font-semibold text-bg focus-ring"
            >
              Explore colors
            </Link>
            <Link
              to="/studio"
              className="focus-blinds-btn inline-flex min-h-12 items-center justify-center rounded-chip border border-line-strong bg-surface px-6 text-sm font-semibold text-ink focus-ring"
            >
              Open studio
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-ink">
          <span>Active primary: {primaryHex}</span>
          <span>Move pointer across the fluted field</span>
        </div>
      </div>
    </section>
  );
}

HeroV7.propTypes = {
  primaryHex: PropTypes.string.isRequired,
};
