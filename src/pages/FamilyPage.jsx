import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import familiesData from '../data/familiesCatalog';
import { anchoredScale, formatColor, generateShadesOnDemand, readableOn } from '../lib/color';
import { familyTransitionName, navigateWithViewTransition } from '../lib/viewTransitions';
import { HueSlice3DPlane } from '../components/family/HueSlice3DPlane';
import { useAppStore } from '../store/useAppStore';
import { useCopiedState } from '../hooks/useCopiedState';
import { setAmbientDom } from '../store/themePersistence';

const FORMAT_BUTTONS = ['hex', 'rgb', 'hsl', 'oklch'];

export default function FamilyPage() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { copyColorValue, reduceMotion } = useAppStore();
  const { copiedKey, markCopied } = useCopiedState(1200);
  const [nearestName, setNearestName] = useState(null);

  const famIndex = useMemo(
    () => familiesData.families.findIndex((f) => f.slug === slug),
    [slug],
  );
  const family = famIndex >= 0 ? familiesData.families[famIndex] : null;

  useEffect(() => {
    setAmbientDom(family?.hex ?? null);
    return () => setAmbientDom(null);
  }, [family?.hex]);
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
  const skipClipFallback = reduceMotion || Boolean(location.state?.viewTransitioned);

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

      {/* Shared View Transition hero (falls back to 0.8s clip-path wipe when opened directly or without VT) */}
      <motion.section
        key={family.slug}
        initial={skipClipFallback ? false : { clipPath: 'inset(0 0 100% 0)' }}
        animate={{ clipPath: 'inset(0 0 0% 0)' }}
        transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
        className="rounded-card border border-line p-6 sm:p-10"
        style={{
          backgroundColor: family.hex,
          color: heroInk,
          viewTransitionName: familyTransitionName(family.slug),
        }}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest">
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
                <span className="text-xs font-medium">Also called:</span>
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
                  data-testid={`copy-${fmt}`}
                  onClick={() => handleCopy(family.hex, `${family.name} ${fmt.toUpperCase()}`, key, fmt)}
                  className="btn-motion rounded-control border px-3 py-2 text-left font-mono text-xs font-semibold focus-ring"
                  style={{ borderColor: 'currentColor' }}
                >
                  <span className="sr-only">{family.name}, click to copy </span>
                  <span className="block text-xs uppercase">{fmt}</span>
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
        {/* Left: 11-step anchored scale ladder (40ms row stagger) */}
        <section className="space-y-3 lg:col-span-4">
          <h2 className="font-display text-2xl font-bold text-ink">11-step scale</h2>
          <div className="space-y-1.5">
            {scale.map((item, idx) => {
              const key = `step-${item.step}`;
              return (
                <motion.button
                  key={`${family.slug}-${item.step}`}
                  type="button"
                  initial={reduceMotion ? false : { opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.34,
                    delay: reduceMotion ? 0 : idx * 0.04,
                    ease: [0.2, 0.8, 0.2, 1],
                  }}
                  onClick={() => handleCopy(item.hex, `${family.name} ${item.step}`, key)}
                  className="flex w-full items-center justify-between rounded-chip border border-line px-3.5 py-2.5 text-left transition-transform hover:-translate-y-0.5 focus-ring"
                  style={{ backgroundColor: item.hex, color: readableOn(item.hex) }}
                >
                  <span className="sr-only">{family.name}, click to copy </span>
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 font-mono text-xs font-bold">{item.step}</span>
                    <span className="text-xs">{item.useFor}</span>
                    {item.isAnchor && (
                      <span className="rounded-[4px] border border-current px-1.5 py-0.5 font-mono text-xs font-bold">
                        Base
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold">
                    {copiedKey === key ? 'Copied' : item.hex}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Right: On-demand 11 x 6 shade grid next to the 3D tilting glossy slice */}
        <section className="space-y-5 lg:col-span-8">
          <h2 className="font-display text-2xl font-bold text-ink">
            Lightness × Chroma spectrum (66 on-demand shades)
          </h2>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="space-y-1.5 rounded-card border border-line bg-surface p-3 xl:col-span-7">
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
                        className="flex h-11 flex-col items-start justify-end rounded-[6px] border border-black/10 p-1.5 font-mono text-xs font-semibold transition-transform hover:-translate-y-0.5 focus-ring"
                        style={{ backgroundColor: cell.hex, color: readableOn(cell.hex) }}
                      >
                        {copiedKey === key ? 'Copied' : cell.hex}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="xl:col-span-5">
              <HueSlice3DPlane
                familyName={family.name}
                hue={family.oklch.h}
                shadeMatrix={shadeMatrix}
                copiedKey={copiedKey}
                onCopyCell={(hex, label, key) => handleCopy(hex, label, key)}
              />
            </div>
          </div>
        </section>
      </div>

      <footer className="flex items-center justify-between border-t border-line pt-6 text-sm font-medium text-ink">
        <a
          href={`/colors/${prevFamily.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigateWithViewTransition(navigate, `/colors/${prevFamily.slug}`, reduceMotion);
          }}
          className="hover:underline focus-ring rounded"
        >
          Prev: {prevFamily.name}
        </a>
        <a
          href={`/colors/${nextFamily.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigateWithViewTransition(navigate, `/colors/${nextFamily.slug}`, reduceMotion);
          }}
          className="hover:underline focus-ring rounded"
        >
          Next: {nextFamily.name}
        </a>
      </footer>
    </div>
  );
}
