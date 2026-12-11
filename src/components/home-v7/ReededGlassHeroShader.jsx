import { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { hexToOklch, hexToRgb, oklchToHex } from '../../lib/color';

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_lens;
uniform vec3 u_bg;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform float u_dark;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

vec3 orbField(vec2 uv, float t) {
  vec2 p1 = vec2(0.65 + 0.16 * sin(t * 0.35), 0.42 + 0.14 * cos(t * 0.27));
  vec2 p2 = vec2(0.80 + 0.12 * cos(t * 0.31), 0.72 + 0.15 * sin(t * 0.23));
  vec2 p3 = vec2(0.48 + 0.18 * sin(t * 0.21 + 1.4), 0.78 + 0.12 * cos(t * 0.33));
  vec2 p4 = vec2(0.75 + 0.14 * cos(t * 0.25 + 2.1), 0.22 + 0.14 * sin(t * 0.29));
  vec2 p5 = vec2(0.32 + 0.15 * sin(t * 0.19 + 3.0), 0.34 + 0.16 * cos(t * 0.22));
  vec2 p6 = vec2(0.88 + 0.08 * sin(t * 0.28 + 0.7), 0.50 + 0.18 * cos(t * 0.18));

  float w1 = exp(-7.5 * dot(uv - p1, uv - p1));
  float w2 = exp(-6.8 * dot(uv - p2, uv - p2));
  float w3 = exp(-6.2 * dot(uv - p3, uv - p3));
  float w4 = exp(-7.2 * dot(uv - p4, uv - p4));
  float w5 = exp(-6.5 * dot(uv - p5, uv - p5));
  float w6 = exp(-7.0 * dot(uv - p6, uv - p6));

  vec3 col = u_bg;
  col = mix(col, u_c0, clamp(w1 * 0.85, 0.0, 0.85));
  col = mix(col, u_c1, clamp(w2 * 0.80, 0.0, 0.80));
  col = mix(col, u_c2, clamp(w3 * 0.75, 0.0, 0.75));
  col = mix(col, u_c3, clamp(w4 * 0.78, 0.0, 0.78));
  col = mix(col, u_c1, clamp(w5 * 0.55, 0.0, 0.55));
  col = mix(col, u_c0, clamp(w6 * 0.65, 0.0, 0.65));
  return col;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 d = vec2((uv.x - u_lens.x) * aspect, uv.y - u_lens.y);
  float dist = length(d);
  float lensMask = smoothstep(0.16, 0.26, dist);

  // 48 vertical fluted glass strips with sine refraction outside the clear lens
  float strip = floor(uv.x * 48.0);
  float stripPhase = fract(uv.x * 48.0) - 0.5;
  float refractX = sin(stripPhase * 3.14159) * 0.018 * lensMask;
  float refractY = cos(strip * 0.7 + u_time * 0.4) * 0.008 * lensMask;
  vec2 sampleUv = clamp(uv + vec2(refractX, refractY), 0.0, 1.0);

  vec3 field = orbField(sampleUv, u_time);
  float fluteHighlight = (1.0 - abs(stripPhase) * 2.0) * 0.035 * lensMask;
  field += vec3(fluteHighlight) * (u_dark > 0.5 ? 0.5 : 0.7);

  // Calm contrast zone on the left/center-left where headline sits
  float calm = smoothstep(0.72, 0.14, uv.x);
  field = mix(field, u_bg, calm * (u_dark > 0.5 ? 0.72 : 0.78));

  // 4% film grain
  float grain = (hash(gl_FragCoord.xy + fract(u_time) * 100.0) - 0.5) * 0.04;
  field = clamp(field + grain, 0.0, 1.0);

  gl_FragColor = vec4(field, 1.0);
}
`;

function toVec3(hex) {
  const { r, g, b } = hexToRgb(hex);
  return [r / 255, g / 255, b / 255];
}

export function ReededGlassHeroShader({ primaryHex, theme }) {
  const canvasRef = useRef(null);
  const pointerRef = useRef({ tx: 0.68, ty: 0.52, x: 0.68, y: 0.52, active: false });
  const [fallback, setFallback] = useState(false);

  const palette = useMemo(() => {
    const base = hexToOklch(primaryHex);
    const c1 = oklchToHex({ l: Math.min(0.72, base.l + 0.08), c: Math.max(0.14, base.c), h: (base.h + 38) % 360 });
    const c2 = oklchToHex({ l: Math.max(0.48, base.l - 0.04), c: Math.max(0.14, base.c), h: (base.h + 150) % 360 });
    const c3 = oklchToHex({ l: Math.min(0.76, base.l + 0.12), c: Math.max(0.12, base.c * 0.9), h: (base.h + 315) % 360 });
    return [primaryHex, c1, c2, c3];
  }, [primaryHex]);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setFallback(true);
      return undefined;
    }

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) {
      setFallback(true);
      return undefined;
    }

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      setFallback(true);
      return undefined;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallback(true);
      return undefined;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uLens = gl.getUniformLocation(prog, 'u_lens');
    const uBg = gl.getUniformLocation(prog, 'u_bg');
    const uDark = gl.getUniformLocation(prog, 'u_dark');
    const uCols = [0, 1, 2, 3].map((i) => gl.getUniformLocation(prog, `u_c${i}`));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
    }, { threshold: 0.02 });
    io.observe(canvas);

    let rafId = 0;
    const start = performance.now();
    const bgHex = theme === 'dark' ? '#0B0B0F' : '#F6F4EE';
    const bgVec = toVec3(bgHex);
    const colVecs = palette.map(toVec3);

    const render = (now) => {
      rafId = requestAnimationFrame(render);
      if (!visible || document.hidden) return;
      const t = (now - start) * 0.001;
      const p = pointerRef.current;
      if (!p.active) {
        p.tx = 0.68 + 0.14 * Math.sin(t * 0.45);
        p.ty = 0.50 + 0.18 * Math.cos(t * 0.35);
      }
      p.x += (p.tx - p.x) * 0.08;
      p.y += (p.ty - p.y) * 0.08;

      gl.uniform1f(uTime, t);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uLens, p.x, p.y);
      gl.uniform3fv(uBg, bgVec);
      gl.uniform1f(uDark, theme === 'dark' ? 1.0 : 0.0);
      colVecs.forEach((v, i) => gl.uniform3fv(uCols[i], v));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    rafId = requestAnimationFrame(render);

    const onMove = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.tx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      pointerRef.current.ty = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
      pointerRef.current.active = true;
    };
    const onPointerMove = (e) => onMove(e.clientX, e.clientY);
    const onPointerLeave = () => { pointerRef.current.active = false; };
    const parent = canvas.parentElement;
    parent?.addEventListener('pointermove', onPointerMove, { passive: true });
    parent?.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('resize', resize);
      parent?.removeEventListener('pointermove', onPointerMove);
      parent?.removeEventListener('pointerleave', onPointerLeave);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [palette, theme]);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage: `conic-gradient(from 140deg at 72% 48%, ${palette[0]}, ${palette[1]}, ${palette[2]}, ${palette[3]}, ${palette[0]})`,
          opacity: theme === 'dark' ? 0.32 : 0.24,
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
    />
  );
}

ReededGlassHeroShader.propTypes = {
  primaryHex: PropTypes.string.isRequired,
  theme: PropTypes.string.isRequired,
};
