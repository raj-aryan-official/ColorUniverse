import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import familiesCatalog from '../../data/familiesCatalog';
import { anchoredScale, hexToOklch, readableOn } from '../../lib/color';
import { useAppStore } from '../../store/useAppStore';

const GROUPS = ['Reds', 'Oranges', 'Yellows', 'Greens', 'Teals', 'Blues', 'Violets', 'Pinks', 'Browns', 'Neutrals'];
const catalog = familiesCatalog.families.map(f => ({ ...f, ok: hexToOklch(f.hex) }));
const ordered = [...catalog].sort((a,b) =>
  Number(a.group === 'Neutrals') - Number(b.group === 'Neutrals') || (a.ok.h || 0) - (b.ok.h || 0));
const groups = { All: ordered };
for (const group of GROUPS) groups[group] = ordered.filter(f => f.group === group);
const saturated = catalog.reduce((best, f) => f.ok.c > best.ok.c ? f : best);
const clamp = (x,n) => Math.max(0, Math.min(n-1, x));

export function SpectrumBarV10() {
  const navigate = useNavigate();
  const { setSitePrimary, sitePrimary } = useAppStore();
  const [group, setGroup] = useState('All');
  const [index, setIndex] = useState(() => Math.max(0, ordered.findIndex(f => f.hex === sitePrimary)));
  const frame = useRef(0);
  const pending = useRef(0);
  const gesture = useRef(null);
  const colors = groups[group];
  const family = colors[index];
  const n = colors.length;
  const primary = family.hex.toUpperCase() === sitePrimary.toUpperCase();
  const apply = () => setSitePrimary(family.hex, 'family:' + family.slug);

  // A fixed paint layer keeps every hit target stable throughout the interaction.
  const bands = useMemo(() => colors.map((c,i) =>
    c.hex+' '+(i*100/n)+'% '+((i+1)*100/n)+'%').join(','), [colors,n]);
  const scale = useMemo(() => anchoredScale(family.hex), [family]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  function select(i, count = n) {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    setIndex(clamp(i,count));
  }
  function at(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    return clamp(Math.floor((event.clientX-rect.left)*n/rect.width), n);
  }
  function move(event) {
    if (!event.isPrimary || (event.pointerType !== 'mouse' && !gesture.current)) return;
    if (gesture.current && Math.abs(gesture.current.x-event.clientX) > 5) gesture.current.drag = true;
    pending.current = at(event);
    if (!frame.current) frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      setIndex(pending.current);
    });
  }
  function key(event) {
    const steps = {ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1,PageUp:10,PageDown:-10};
    if (Object.hasOwn(steps,event.key)) select(index+steps[event.key]);
    else if (event.key === 'Home') select(0);
    else if (event.key === 'End') select(n-1);
    else if (event.key === 'Enter') navigate('/colors/'+family.slug);
    else if (event.key.toLowerCase() === 'u') apply();
    else return;
    event.preventDefault();
  }
  return (
    <section aria-label="Spectrum colors" className="cu-spectrum mx-auto w-full max-w-[1280px] px-4 lg:px-6">
      <div className="space-y-1">
        <h2 className="font-display text-[clamp(1.9rem,3.6vw,3rem)] font-medium text-ink">Every color, in order</h2>
        <p className="text-base text-ink-muted">{ordered.length} families sorted by hue. Hover or tap a stripe.</p>
      </div>
      <div role="group" aria-label="Spectrum groups" className="cu-filters">
        {Object.keys(groups).map(g => (
          <button key={g} type="button" aria-pressed={group === g} className="focus-ring"
            onClick={() => {
              if (group === g) return;
              const match = groups[g].indexOf(family);
              select(match < 0 ? Math.floor(groups[g].length/2) : match, groups[g].length);
              setGroup(g);
            }}>
            {g !== 'All' && <i aria-hidden="true" style={{background:groups[g][Math.floor(groups[g].length/2)].hex}} />}
            {g}{g !== 'All' && ' ('+groups[g].length+')'}
          </button>
        ))}
      </div>
      <div className="cu-ribbon focus-ring" role="slider" tabIndex={0}
        aria-label="Color spectrum stripes" aria-valuemin={1} aria-valuemax={n} aria-valuenow={index+1}
        aria-valuetext={family.name+' '+family.hex} aria-keyshortcuts="Enter U" onKeyDown={key}
        style={{'--sample':family.hex, '--pos':((index+.5)/n*100)+'%'}}
        onPointerMove={move}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          gesture.current = { x:e.clientX, id:e.pointerId, drag:false };
          select(at(e));
        }}
        onPointerCancel={() => { gesture.current=null; }}
        onPointerUp={e => {
          const start = gesture.current;
          if (!start || start.id !== e.pointerId) return;
          gesture.current=null;
          const i = at(e);
          select(i);
          if (e.pointerType === 'mouse' && !start.drag && Math.abs(start.x-e.clientX)<6) {
            navigate('/colors/'+colors[i].slug);
          }
        }}>
        <div key={group} className="cu-bands" style={{backgroundImage:'linear-gradient(to right,'+bands+')'}} />
        <div className="cu-cursor" aria-hidden="true"><i className="j-bean" /></div>
      </div>
      <div className="cu-readout">
        <button type="button" className="focus-ring" aria-label="Previous color" onClick={()=>select((index+n-1)%n)}>‹</button>
        <div className="cu-selection">
          <strong>{family.name}</strong>
          <span>{family.hex} · {index+1} / {n}</span>
          <div aria-hidden="true">{[1,3,5,7,9].map(step=><i key={step} style={{background:scale[step].hex}} />)}</div>
        </div>
        <button type="button" className="focus-ring" aria-label="Next color" onClick={()=>select((index+1)%n)}>›</button>
      </div>
      <div className="cu-options">
        <Link className="focus-ring" to={'/colors/'+family.slug}>Open</Link>
        <button type="button" onClick={apply} className="focus-ring" aria-pressed={primary}
          style={{backgroundColor:family.hex,color:readableOn(family.hex)}}>{primary && <span aria-hidden="true">✓ </span>}Use as primary</button>
      </div>
      <div className="cu-summary text-ink-muted">
        <span>{ordered.length} families, {groups.Neutrals.length} in Neutrals, most saturated:</span>
        <Link to={'/colors/'+saturated.slug} className="focus-ring">
          <i style={{background:saturated.hex}} aria-hidden="true" />{saturated.name}
        </Link>
      </div>
    </section>
  );
}
