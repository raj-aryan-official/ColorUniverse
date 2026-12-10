import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import familiesData from '../data/families.json';
import { anchoredScale, formatColor, generateShadesOnDemand, readableOn } from '../lib/color';
import { useAppStore } from '../store/useAppStore';
import { useCopiedState } from '../hooks/useCopiedState';

const FORMAT_BUTTONS = ['hex', 'rgb', 'hsl', 'oklch'];

export default function FamilyPage() {
  const { slug } = useParams();
  const { copyColorValue, reduceMotion } = useAppStore();
  const { copiedKey, markCopied } = useCopiedState();
  const [nearestName, setNearestName] = useState(null);

  const famIndex = useMemo(
    () => familiesData.families.findIndex((f) => f.slug === slug),
    [slug],
  );
  const family = famIndex >= 0 ? familiesData.families[famIndex] : null;
  const prevFamily =
    famIndex > 0 ? familiesData.families[famIndex - 1] : familiesData.families[familiesData.families.length - 1];
  const nextFamily =
    famIndex >= 0 && famIndex < familiesData.families.length - 1
      ? familiesData.families[famIndex + 1]
      : familiesData.families[0];

  useEffect(() => {
    if (!family) return undefined;
    let alive = true;
    import('../lib/colorNames')
      .then((mod) => {
        if (!alive) return;
        setNearestName(mod.nearestColorName(family.hex));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [family]);

  const scale = useMemo(() => (family ? anchoredScale(family.hex) : []), [family]);
  const shadeMatrix = useMemo(
    () => (family ? generateShadesOnDemand(family.hex) : []),
    [family],
  );

  if (!family) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-ink">Color family not found</h1>
        <p className="mt-2 text-sm text-ink-muted">No family matched &ldquo;{slug}&rdquo;.</p>
        <Link
          to="/colors"
          className="btn-motion mt-6 inline-flex h-10 items-center rounded-control bg-ink px-5 text-sm font-semibold text-bg focus-ring"
        >
          Back to colors
        </Link>
      </div>
    );
  }

  const heroInk = readableOn(family.hex);

  const handleCopy = async (hex, label, key, fmt) => {
    await copyColorValue({ hex, label, formatOverride: fmt });
    markCopied(key);
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
        <Link to="/colors" className="hover:underline focus-ring rounded">Colors</Link>
        {' / '}
        <span>{family.group}</span>
        {' / '}
        <span className="font-semibold text-ink">{family.name}</span>
      </nav>

      {/* Clip-path hero panel */}
      <motion.section
        initial={reduceMotion ? false : { clipPath: 'inset(0 0 100% 0)' }}
        animate={{ clipPath: 'inset(0 0 0% 0)' }}
        transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
        className="rounded-card border border-line p-6 sm:p-10"
        style={{ backgroundColor: family.hex, color: heroInk }}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest opacity-80">
              {family.group}
            </p>
            <h1 className="font-display text-5xl font-bold tracking-tight sm:text-7xl">
              {family.name}
            </h1>
            {nearestName && nearestName.name.toLowerCase() !== family.name.toLowerCase() && (
              <p className="text-xs opacity-85">
                Nearest weighted match: {nearestName.name} ({nearestName.hex})
              </p>
            )}
            {family.aliases?.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2">
                <span className="text-xs font-medium opacity-80">Also called:</span>
                {family.aliases.map((alias) => (
                  <span
                    key={alias}
                    className="rounded-chip border px-2 py-0.5 text-xs font-medium"
                    style={{ borderColor: 'currentColor' }}
                  >
                    {alias}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FORMAT_BUTTONS.map((fmt) => {
              const key = `hero-${fmt}`;
              const labelText = formatColor(family.hex, fmt);
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => handleCopy(family.hex, `${family.name} ${fmt.toUpperCase()}`, key, fmt)}
                  aria-label={`${family.name}, ${labelText}, click to copy`}
                  className="btn-motion rounded-control border px-3 py-2 text-left font-mono text-xs font-semibold focus-ring"
                  style={{ borderColor: 'currentColor' }}
                >
                  <span className="block text-[10px] uppercase opacity-75">{fmt}</span>
                  <span>{copiedKey === key ? 'Copied' : labelText}</span>
                </button>
              );
            })}
            <Link
              to={`/studio?p=${family.hex.slice(1)}`}
              className="btn-motion inline-flex h-[46px] items-center rounded-control border bg-surface px-4 text-xs font-semibold text-ink focus-ring"
              style={{ borderColor: 'currentColor' }}
            >
              Use as primary in studio
            </Link>
          </div>
        </div>
      </motion.section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: 11-step anchored scale ladder */}
        <section className="space-y-3 lg:col-span-5">
          <h2 className="font-display text-2xl font-bold text-ink">11-step scale</h2>
          <div className="space-y-1.5">
            {scale.map((item) => {
              const key = `step-${item.step}`;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => handleCopy(item.hex, `${family.name} ${item.step}`, key)}
                  aria-label={`${family.name} ${item.step}, hex ${item.hex.slice(1)}, click to copy`}
                  className="flex w-full items-center justify-between rounded-chip border border-line px-3.5 py-2.5 text-left transition-transform hover:-translate-y-0.5 focus-ring"
                  style={{ backgroundColor: item.hex, color: readableOn(item.hex) }}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 font-mono text-xs font-bold">{item.step}</span>
                    <span className="text-xs opacity-90">{item.useFor}</span>
                    {item.isAnchor && (
                      <span className="rounded-[4px] border border-current px-1.5 py-0.5 font-mono text-[10px] font-bold">
                        Base
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs font-semibold">
                    {copiedKey === key ? 'Copied' : item.hex}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: On-demand 11 lightness x 6 chroma shade grid */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-ink">
              Lightness x Chroma spectrum (66 on-demand shades)
            </h2>
            <span className="font-mono text-xs text-ink-muted">
              Hue {Math.round(family.oklch.h)}°
            </span>
          </div>

          <div className="space-y-1.5 rounded-card border border-line bg-surface p-3">
            {shadeMatrix.map((row, rIdx) => (
              <div key={`row-${rIdx}`} className="grid grid-cols-6 gap-1.5">
                {row.map((cell) => {
                  const key = `cell-${cell.id}`;
                  return (
                    <button
                      key={cell.id}
                      type="button"
                      onClick={() => handleCopy(cell.hex, `${family.name} shade`, key)}
                      aria-label={`${family.name}, hex ${cell.hex.slice(1)}, click to copy`}
                      className="flex h-12 flex-col items-start justify-end rounded-[6px] border border-black/10 p-1.5 font-mono text-[10px] font-semibold transition-transform hover:-translate-y-0.5 focus-ring"
                      style={{ backgroundColor: cell.hex, color: readableOn(cell.hex) }}
                    >
                      {copiedKey === key ? 'Copied' : cell.hex}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      </div>

      <footer className="flex items-center justify-between border-t border-line pt-6 text-sm font-medium text-ink">
        <Link to={`/colors/${prevFamily.slug}`} className="hover:underline focus-ring rounded">
          Prev: {prevFamily.name}
        </Link>
        <Link to={`/colors/${nextFamily.slug}`} className="hover:underline focus-ring rounded">
          Next: {nextFamily.name}
        </Link>
      </footer>
    </div>
  );
}
