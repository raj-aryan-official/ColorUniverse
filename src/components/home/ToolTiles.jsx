import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { contrastRatio, deriveRoles, formatColor, lerpOklchHex, normalizeHex, oklabDistance, readableOn } from '../../lib/color';
import { generateHarmonyPalette, parseAnyColor } from '../../lib/colorTools';
import { useAppStore } from '../../store/useAppStore';

const SAMPLE_IMAGE_COLORS = ['#E63946', '#F4A261', '#E9C46A', '#2A9D8F', '#264653'];

function TileHeader({ code, title, to }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="space-y-0.5">
        <span className="block font-mono text-xs uppercase tracking-[0.08em] text-ink-muted">{code}</span>
        <h2 className="font-display text-lg font-medium leading-snug text-ink sm:text-xl">{title}</h2>
      </div>
      <Link
        to={to}
        className="shrink-0 rounded px-1.5 py-0.5 font-mono text-xs font-medium text-ink underline underline-offset-4 focus-ring"
      >
        Open
      </Link>
    </div>
  );
}

export function GenerateTile() {
  const { copyColorValue } = useAppStore();
  const [colors, setColors] = useState(() => generateHarmonyPalette('analogous', '#2F45D9'));

  const roll = useCallback(() => {
    const seed = `#${Math.floor(Math.random() * 0xffffff)
      .toString(16)
      .padStart(6, '0')}`;
    setColors(generateHarmonyPalette('analogous', seed));
  }, []);

  return (
    <section
      aria-label="Generate palette"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
          e.preventDefault();
          roll();
        }
      }}
      className="tile-lift col-span-6 order-6 flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-surface p-3.5 focus-ring lg:col-span-4"
    >
      <TileHeader code="03  Generate" title="Generate — press Space" to="/tools/generate" />

      <div className="grid h-20 grid-cols-5 gap-1">
        {colors.map((hex, i) => (
          <button
            key={`${hex}-${i}`}
            type="button"
            onClick={() => copyColorValue(hex)}
            title={`Copy ${hex}`}
            className="flex flex-col items-center justify-end rounded-[6px] border border-line p-1 font-mono text-xs focus-ring"
            style={{ backgroundColor: hex, color: readableOn(hex) }}
          >
            <span className="hidden sm:inline">{hex.slice(1)}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={roll}
        className="min-h-10 w-full rounded-control border border-line bg-surface-2 px-3 font-mono text-xs font-semibold text-ink hover:border-line-strong focus-ring"
      >
        Roll harmony
      </button>
    </section>
  );
}

export function ContrastTile() {
  const [fg, setFg] = useState('#16140F');
  const [bg, setBg] = useState('#F7F5EF');

  const ratio = useMemo(() => contrastRatio(fg, bg), [fg, bg]);
  const aa = ratio >= 4.5;
  const aaa = ratio >= 7;

  return (
    <section
      aria-label="Contrast checker"
      className="tile-lift col-span-6 order-7 flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-surface p-3.5 lg:col-span-4"
    >
      <TileHeader code="04  Contrast" title="Contrast — two colors" to="/tools/contrast" />

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 font-mono text-xs text-ink-muted">
          <span>Text</span>
          <input
            type="text"
            aria-label="Foreground hex"
            value={fg}
            onChange={(e) => {
              const p = parseAnyColor(e.target.value);
              setFg(p || e.target.value);
            }}
            className="w-full rounded-control border border-line bg-surface-2 px-2 py-1.5 font-mono text-xs text-ink focus-ring"
          />
        </label>
        <label className="space-y-1 font-mono text-xs text-ink-muted">
          <span>Bg</span>
          <input
            type="text"
            aria-label="Background hex"
            value={bg}
            onChange={(e) => {
              const p = parseAnyColor(e.target.value);
              setBg(p || e.target.value);
            }}
            className="w-full rounded-control border border-line bg-surface-2 px-2 py-1.5 font-mono text-xs text-ink focus-ring"
          />
        </label>
      </div>

      <div
        className="flex items-center justify-between rounded-control border border-line px-3 py-2"
        style={{ backgroundColor: normalizeHex(bg), color: normalizeHex(fg) }}
      >
        <span className="font-mono text-sm font-bold">{ratio.toFixed(2)}:1</span>
        <div className="flex items-center gap-1.5 font-mono text-xs">
          <span>{aa ? 'AA Pass' : 'AA Fail'}</span>
          <span>·</span>
          <span>{aaa ? 'AAA' : 'No AAA'}</span>
        </div>
      </div>
    </section>
  );
}

export function GradientTile() {
  const { copyPlainText } = useAppStore();
  const [stops, setStops] = useState([
    { hex: '#2F45D9', pos: 0 },
    { hex: '#E0607E', pos: 52 },
    { hex: '#F4A261', pos: 100 },
  ]);

  const css = useMemo(() => {
    const sorted = [...stops].sort((a, b) => a.pos - b.pos);
    const expanded = [
      sorted[0].hex,
      lerpOklchHex(sorted[0].hex, sorted[1].hex, 0.5),
      sorted[1].hex,
      lerpOklchHex(sorted[1].hex, sorted[2].hex, 0.5),
      sorted[2].hex,
    ];
    return `linear-gradient(90deg, ${expanded.join(', ')})`;
  }, [stops]);

  return (
    <section
      aria-label="Gradient maker"
      className="tile-lift col-span-6 order-8 flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-surface p-3.5 lg:col-span-4"
    >
      <TileHeader code="05  Gradient" title="Gradient — drag the stops" to="/tools/gradient" />

      <div className="h-12 w-full rounded-control border border-line" style={{ backgroundImage: css }} />

      <div className="grid grid-cols-3 gap-1.5">
        {stops.map((s, idx) => (
          <div key={idx} className="space-y-1">
            <input
              type="range"
              min={0}
              max={100}
              aria-label={`Gradient stop ${idx + 1} position`}
              value={s.pos}
              onChange={(e) => {
                const pos = Number(e.target.value);
                setStops((prev) => prev.map((item, i) => (i === idx ? { ...item, pos } : item)));
              }}
              className="w-full accent-accent"
            />
            <input
              type="color"
              aria-label={`Gradient stop ${idx + 1} color`}
              value={s.hex}
              onChange={(e) => {
                const hex = e.target.value.toUpperCase();
                setStops((prev) => prev.map((item, i) => (i === idx ? { ...item, hex } : item)));
              }}
              className="h-7 w-full cursor-pointer rounded border border-line bg-surface-2"
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => copyPlainText(`background: ${css};`, stops[0].hex, 'CSS')}
        className="min-h-10 w-full rounded-control border border-line bg-surface-2 px-3 font-mono text-xs font-semibold text-ink hover:border-line-strong focus-ring"
      >
        Copy CSS
      </button>
    </section>
  );
}

export function ConvertTile() {
  const { copyPlainText } = useAppStore();
  const [raw, setRaw] = useState('#2F45D9');
  const hex = useMemo(() => parseAnyColor(raw) || '#2F45D9', [raw]);

  return (
    <section
      aria-label="Color converter"
      className="tile-lift col-span-6 order-9 flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-surface p-3.5 lg:col-span-4"
    >
      <TileHeader code="06  Convert" title="Convert — paste any color" to="/tools/convert" />

      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="h-9 w-9 shrink-0 rounded-control border border-line"
          style={{ backgroundColor: hex }}
        />
        <input
          type="text"
          aria-label="Color to convert"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          className="w-full rounded-control border border-line bg-surface-2 px-2.5 py-2 font-mono text-xs text-ink focus-ring"
        />
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {['hex', 'rgb', 'hsl', 'oklch'].map((fmt) => {
          const val = formatColor(hex, fmt);
          return (
            <button
              key={fmt}
              type="button"
              onClick={() => copyPlainText(val, hex, fmt.toUpperCase())}
              className="break-all rounded-control border border-line bg-surface-2 px-2 py-1.5 text-left font-mono text-xs leading-tight text-ink hover:border-line-strong focus-ring"
              title={val}
            >
              {val}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function ImageTile() {
  const { copyColorValue } = useAppStore();
  const [swatches, setSwatches] = useState(SAMPLE_IMAGE_COLORS);

  const onFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;
        const picked = [];
        for (let i = 0; i < 5; i++) {
          const idx = Math.floor((i / 5) * (data.length / 4)) * 4;
          const toHex = (n) => n.toString(16).padStart(2, '0').toUpperCase();
          picked.push(`#${toHex(data[idx])}${toHex(data[idx + 1])}${toHex(data[idx + 2])}`);
        }
        setSwatches(picked);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <section
      aria-label="Image to palette"
      className="tile-lift col-span-6 order-10 flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-surface p-3.5 lg:col-span-4"
    >
      <TileHeader code="07  Image" title="Image — pick from a photo" to="/tools/image" />

      <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-control border border-dashed border-line-strong bg-surface-2 px-3 py-2 text-center font-mono text-xs text-ink hover:bg-surface-3 focus-within:ring-2">
        <span>Drop or choose image</span>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => onFile(e.target.files?.[0])}
          className="sr-only"
        />
      </label>

      <div className="grid h-14 grid-cols-5 gap-1">
        {swatches.map((hex, i) => (
          <button
            key={`${hex}-${i}`}
            type="button"
            onClick={() => copyColorValue(hex)}
            className="flex items-end justify-center rounded-[6px] border border-line p-1 font-mono text-xs focus-ring"
            style={{ backgroundColor: hex, color: readableOn(hex) }}
          >
            <span className="hidden sm:inline">{hex.slice(1)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function DoctorTile() {
  const [input, setInput] = useState('#2F45D9, #3147DC, #F7F5EF, #16140F, #8892B0');
  const report = useMemo(() => {
    const list = [...new Set((input.match(/#[0-9A-Fa-f]{6}/g) || []).map((m) => m.toUpperCase()))];
    const palette = list.length ? list : ['#2F45D9', '#F7F5EF', '#16140F'];
    const duplicates = [];
    for (let i = 0; i < palette.length; i += 1) {
      for (let j = i + 1; j < palette.length; j += 1) {
        if (oklabDistance(palette[i], palette[j]) < 0.06) duplicates.push(palette[j]);
      }
    }
    const contrastIssues = palette.filter((fg) => contrastRatio(fg, '#FFFFFF') < 4.5 && contrastRatio(fg, '#0C0C10') < 4.5);
    return { duplicates, contrastIssues, roles: deriveRoles(palette[0]) };
  }, [input]);

  return (
    <section
      aria-label="Palette doctor"
      className="tile-lift col-span-6 order-11 flex flex-col justify-between gap-3 rounded-[12px] border border-line bg-surface p-3.5 lg:col-span-4"
    >
      <TileHeader code="08  Doctor" title="Doctor — check your palette" to="/tools/doctor" />

      <textarea
        rows={2}
        aria-label="Hex colors to audit"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        className="w-full resize-none rounded-control border border-line bg-surface-2 px-2.5 py-1.5 font-mono text-xs text-ink focus-ring"
      />

      <ul className="space-y-1 font-mono text-xs text-ink-muted">
        <li>
          Duplicates: <strong className="text-ink">{report.duplicates.length}</strong>
        </li>
        <li>
          Contrast issues: <strong className="text-ink">{report.contrastIssues.length}</strong>
        </li>
        <li>
          Primary role: <strong className="text-ink">{report.roles.primary}</strong>
        </li>
      </ul>
    </section>
  );
}
