import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { anchoredScale, deriveRoles, readableOn } from '../../lib/color';
import { Reveal } from '../MotionPrimitives';
import { useAppStore } from '../../store/useAppStore';

export function StepFollowsDemo() {
  const [seedHex, setSeedHex] = useState('#2F45D9');
  const { copyColorValue } = useAppStore();

  const baseScale = useMemo(() => anchoredScale('#2F45D9'), []);
  const roles = useMemo(() => deriveRoles(seedHex), [seedHex]);
  const primaryInk = readableOn(roles.primary);
  const accentInk = readableOn(roles.accent);
  const neutScale = useMemo(() => anchoredScale(roles.neutral), [roles.neutral]);
  const surf50 = neutScale[0].hex;
  const line200 = neutScale[2].hex;
  const muted700 = neutScale[7].hex;
  const ink950 = neutScale[10].hex;

  return (
    <section className="mx-auto w-full max-w-[1360px] px-4 py-20 sm:px-6 lg:px-8">
      <Reveal>
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl space-y-2">
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Click a step, the whole palette follows
            </h2>
            <p className="text-sm text-ink-muted sm:text-base">
              Pick any step on the 50–950 scale below. Primary pins that exact color, and every supporting role recalculates instantaneously in OKLCH.
            </p>
          </div>
          <Link
            to={`/studio?p=${seedHex.slice(1)}`}
            className="btn-motion inline-flex h-10 shrink-0 items-center rounded-control border border-line bg-surface px-4 text-sm font-medium text-ink focus-ring"
          >
            Open in Studio
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 11-step selector ladder */}
          <div className="grid grid-cols-3 gap-1.5 rounded-card border border-line bg-surface p-4 sm:grid-cols-6 lg:col-span-5 lg:grid-cols-1">
            {baseScale.map((stepObj) => {
              const active = seedHex === stepObj.hex;
              return (
                <button
                  key={stepObj.step}
                  type="button"
                  onClick={() => setSeedHex(stepObj.hex)}
                  aria-pressed={active}
                  className={`flex flex-col items-center justify-between rounded-chip border px-2 py-2.5 text-left transition-transform hover:-translate-y-0.5 focus-ring lg:flex-row lg:px-3 lg:py-2 ${
                    active ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : 'border-line'
                  }`}
                  style={{ backgroundColor: stepObj.hex, color: readableOn(stepObj.hex) }}
                >
                  <span className="sr-only">Set primary to step </span>
                  <span className="font-mono text-xs font-bold">{stepObj.step}</span>
                  <span className="hidden font-mono text-xs lg:inline">{stepObj.hex}</span>
                </button>
              );
            })}
          </div>

          {/* Live mock screen preview */}
          <div
            className="rounded-card border p-6 transition-colors duration-150 lg:col-span-7"
            style={{ backgroundColor: surf50, borderColor: line200, color: ink950 }}
          >
            <div className="mb-6 flex items-center justify-between border-b pb-4" style={{ borderColor: line200 }}>
              <div className="flex items-center gap-2.5">
                <span className="h-4 w-4 rounded-chip" style={{ backgroundColor: roles.primary }} />
                <span className="font-display text-lg font-bold">Live Preview System</span>
              </div>
              <span
                className="rounded-chip px-2.5 py-1 font-mono text-xs font-semibold"
                style={{ backgroundColor: roles.accent, color: accentInk }}
              >
                {roles.primary}
              </span>
            </div>

            <div className="space-y-4">
              <h3 className="font-display text-2xl font-bold">
                Semantic roles rebuild without losing readability
              </h3>
              <p className="text-sm" style={{ color: muted700 }}>
                Secondary shifts harmonically while tinted neutral keeps hairlines and text crisp across every lightness step.
              </p>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  className="rounded-control px-4 py-2 text-sm font-semibold"
                  style={{ backgroundColor: roles.primary, color: primaryInk }}
                >
                  Primary action
                </button>
                <button
                  type="button"
                  className="rounded-control px-4 py-2 text-sm font-semibold"
                  style={{ backgroundColor: roles.secondary, color: readableOn(roles.secondary) }}
                >
                  Secondary
                </button>
                <button
                  type="button"
                  className="rounded-control px-4 py-2 text-sm font-semibold"
                  style={{ backgroundColor: roles.accent, color: accentInk }}
                >
                  Accent badge
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-4">
                {[
                  ['Primary', roles.primary],
                  ['Secondary', roles.secondary],
                  ['Accent', roles.accent],
                  ['Neutral', roles.neutral],
                ].map(([label, hex]) => (
                  <div
                    key={label}
                    className="rounded-control border p-2.5"
                    style={{ borderColor: line200, backgroundColor: '#FFFFFF' }}
                  >
                    <div className="mb-2 h-8 rounded-[4px]" style={{ backgroundColor: hex }} />
                    <p className="text-xs font-semibold text-[#14130F]">{label}</p>
                    <p className="font-mono text-xs text-[#57534A]">{hex}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => copyColorValue({ hex: roles.primary, label: 'Demo primary' })}
            className="btn-motion rounded-control bg-ink px-4 py-2 text-xs font-semibold text-bg focus-ring"
          >
            Copy primary
          </button>
          <Link
            to={`/studio?p=${seedHex.slice(1)}`}
            className="btn-motion rounded-control border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink focus-ring"
          >
            Open in Studio
          </Link>
          <button
            type="button"
            onClick={() => setSeedHex('#2F45D9')}
            className="btn-motion rounded-control border border-line bg-surface px-4 py-2 text-xs font-medium text-ink-muted hover:text-ink focus-ring"
          >
            Reset
          </button>
        </div>
      </Reveal>
    </section>
  );
}
