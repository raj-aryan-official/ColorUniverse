import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatColor, readableOn } from '../lib/color';
import { encodePaletteParam } from '../lib/colorTools';
import { useAppStore } from '../store/useAppStore';

export default function ImagePalettePage({ embedded = false }) {
  const { copyFormat, copyColorValue } = useAppStore();
  const canvasRef = useRef(null);
  const workerRef = useRef(null);
  const [colors, setColors] = useState(['#E63946', '#F4A261', '#2A9D8F', '#264653', '#E9C46A']);
  const [count, setCount] = useState(5);
  const [pickedHex, setPickedHex] = useState(null);
  const [status, setStatus] = useState('Choose an image or use the sample canvas.');

  useEffect(() => {
    const worker = new Worker(new URL('../workers/imageWorker.js', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    worker.onmessage = (ev) => {
      if (ev.data?.colors?.length) {
        setColors(ev.data.colors);
        setStatus(`Extracted ${ev.data.colors.length} colors locally in browser.`);
      }
    };
    return () => worker.terminate();
  }, []);

  const extractFromCanvas = (targetCount = count) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    workerRef.current?.postMessage({ data: imgData.data, count: targetCount });
  };

  const drawSample = () => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = 400;
    c.height = 240;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 400, 240);
    grad.addColorStop(0, '#1D3557');
    grad.addColorStop(0.35, '#2A9D8F');
    grad.addColorStop(0.68, '#E9C46A');
    grad.addColorStop(1, '#E63946');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 400, 240);
    extractFromCanvas();
  };

  useEffect(() => {
    drawSample();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setStatus('Downscaling and extracting...');
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 400 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const c = canvasRef.current;
    c.width = w;
    c.height = h;
    c.getContext('2d').drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    extractFromCanvas();
  };

  const pickCanvasPixel = (e) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = Math.max(0, Math.min(c.width - 1, Math.floor(((e.clientX - rect.left) / rect.width) * c.width)));
    const y = Math.max(0, Math.min(c.height - 1, Math.floor(((e.clientY - rect.top) / rect.height) * c.height)));
    const px = c.getContext('2d').getImageData(x, y, 1, 1).data;
    const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    setPickedHex(hex);
  };

  const handleEyeDropper = async () => {
    if (!('EyeDropper' in window)) return;
    try {
      const ed = new window.EyeDropper();
      const res = await ed.open();
      if (res?.sRGBHex) setPickedHex(res.sRGBHex.toUpperCase());
    } catch {
      // Cancelled by user
    }
  };

  const HeadingTag = embedded ? 'h2' : 'h1';
  return (
    <div className={embedded ? 'space-y-3' : 'mx-auto w-full max-w-[1440px] space-y-3 px-3 py-3 sm:px-5'}>
      <header className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <HeadingTag className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            Image to palette
          </HeadingTag>
          <p className="text-sm text-ink-muted">
            {status} Images stay in your browser and never upload.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="btn-motion cursor-pointer rounded-control bg-ink px-4 py-2 text-xs font-semibold text-bg focus-within:ring-2">
            <span>Choose image</span>
            <input type="file" accept="image/*" onChange={(e) => handleFile(e.target.files?.[0])} className="sr-only" />
          </label>
          <label className="btn-motion cursor-pointer rounded-control border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink focus-within:ring-2 sm:hidden">
            <span>Camera</span>
            <input type="file" accept="image/*" capture="environment" onChange={(e) => handleFile(e.target.files?.[0])} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={drawSample}
            className="rounded-control border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink focus-ring"
          >
            Load sample
          </button>
          {'EyeDropper' in window && (
            <button
              type="button"
              onClick={handleEyeDropper}
              className="rounded-control border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink focus-ring"
            >
              Eyedropper
            </button>
          )}
          <Link
            to={`/generate?c=${encodePaletteParam(colors)}`}
            className="rounded-control border border-line bg-surface-2 px-3.5 py-2 text-xs font-semibold text-ink focus-ring"
          >
            Open in generator
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          className="space-y-3 rounded-card border border-line bg-surface p-4 lg:col-span-6"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Click image to pick exact pixel</span>
            <label className="flex items-center gap-2">
              <span>Colors: {count}</span>
              <input
                type="range"
                min={5}
                max={8}
                value={count}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setCount(n);
                  extractFromCanvas(n);
                }}
                aria-label="Extracted color count"
              />
            </label>
          </div>
          <canvas
            ref={canvasRef}
            onClick={pickCanvasPixel}
            className="w-full cursor-crosshair rounded-control border border-line"
          />
          {pickedHex && (
            <div className="flex items-center justify-between rounded-control border border-line bg-surface-2 px-3 py-2 text-xs">
              <span className="flex items-center gap-2 font-mono font-semibold text-ink">
                <span className="h-4 w-4 rounded border border-line" style={{ backgroundColor: pickedHex }} />
                Picked: {pickedHex}
              </span>
              <button
                type="button"
                onClick={() => copyColorValue({ hex: pickedHex, label: 'Picked pixel' })}
                className="rounded border border-line bg-surface px-2.5 py-1 font-semibold text-ink focus-ring"
              >
                Copy
              </button>
            </div>
          )}
        </section>

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
          {colors.map((hex, i) => (
            <button
              key={`${hex}-${i}`}
              type="button"
              onClick={() => copyColorValue({ hex, label: `Extracted ${i + 1}` })}
              className="flex min-h-[96px] flex-col justify-between rounded-card border border-line p-4 text-left focus-ring"
              style={{ backgroundColor: hex, color: readableOn(hex) }}
            >
              <span className="text-xs font-medium">Swatch {i + 1}</span>
              <span className="font-mono text-sm font-bold">{formatColor(hex, copyFormat)}</span>
            </button>
          ))}
        </section>
      </div>
    </div>
  );
}
