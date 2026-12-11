import { anchoredScale, contrastRatio, readableOn } from './color';

export function formatExportCode(roles, tab) {
  const entries = Object.entries(roles);
  if (tab === 'tailwind') {
    return `export default {\n  theme: {\n    extend: {\n      colors: ${JSON.stringify(roles, null, 8).replace(/\n}$/, '\n      }')}\n    }\n  }\n};`;
  }
  if (tab === 'tailwind4') {
    return ['@theme {', ...entries.map(([k, v]) => `  --color-${k}: ${v};`), '}'].join('\n');
  }
  if (tab === 'scss') {
    return entries.map(([k, v]) => `$color-${k}: ${v};`).join('\n');
  }
  if (tab === 'json') {
    return JSON.stringify(roles, null, 2);
  }
  if (tab === 'android') {
    return ['<resources>', ...entries.map(([k, v]) => `  <color name="cu_${k}">${v}</color>`), '</resources>'].join('\n');
  }
  if (tab === 'swiftui') {
    return [
      'import SwiftUI',
      'extension Color {',
      ...entries.map(([k, v]) => `  static let ${k} = Color(hex: "${v}")`),
      '}',
    ].join('\n');
  }
  if (tab === 'flutter') {
    return [
      "import 'package:flutter/material.dart';",
      'class AppColors {',
      ...entries.map(([k, v]) => `  static const Color ${k} = Color(0xFF${v.slice(1)});`),
      '}',
    ].join('\n');
  }
  return [':root {', ...entries.map(([k, v]) => `  --color-${k}: ${v};`), '}'].join('\n');
}

export function downloadStyleGuidePng(roles, name = 'palette', themeMode = 'light') {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const dark = themeMode === 'dark';

  ctx.fillStyle = dark ? '#0B0B0F' : '#F6F4EE';
  ctx.fillRect(0, 0, 1080, 1350);

  ctx.fillStyle = dark ? '#EDEAE2' : '#14130F';
  ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText(`Color Universe — ${name}`, 64, 96);

  ctx.fillStyle = dark ? '#A8A59C' : '#5E5B52';
  ctx.font = '22px monospace';
  ctx.fillText(`Primary ${roles.primary} · Secondary ${roles.secondary} · Accent ${roles.accent}`, 64, 140);

  const roleEntries = [
    ['Primary', roles.primary],
    ['Secondary', roles.secondary],
    ['Accent', roles.accent],
    ['Neutral', roles.neutral],
    ['Success', roles.success],
    ['Warning', roles.warning],
    ['Error', roles.error],
    ['Info', roles.info],
  ];

  // Top role cards
  roleEntries.slice(0, 4).forEach(([label, hex], i) => {
    const x = 64 + i * 244;
    ctx.fillStyle = hex;
    ctx.fillRect(x, 180, 224, 150);
    ctx.fillStyle = readableOn(hex);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(label, x + 16, 220);
    ctx.font = '18px monospace';
    ctx.fillText(hex, x + 16, 305);
  });

  // 11-step scales
  let y = 380;
  for (const [label, hex] of roleEntries.slice(0, 4)) {
    ctx.fillStyle = dark ? '#EDEAE2' : '#14130F';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`${label} 11-step OKLCH scale`, 64, y);
    const scale = anchoredScale(hex);
    scale.forEach((step, idx) => {
      const sx = 64 + idx * 86;
      ctx.fillStyle = step.hex;
      ctx.fillRect(sx, y + 14, 78, 74);
      ctx.fillStyle = readableOn(step.hex);
      ctx.font = '13px monospace';
      ctx.fillText(String(step.step), sx + 8, y + 40);
      ctx.fillText(step.hex.slice(1), sx + 8, y + 76);
    });
    y += 126;
  }

  // Contrast pairs & mock footer card
  ctx.fillStyle = dark ? '#121217' : '#FFFFFF';
  ctx.fillRect(64, 920, 952, 340);
  ctx.strokeStyle = dark ? 'rgba(237,234,226,0.2)' : 'rgba(20,19,15,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 920, 952, 340);

  ctx.fillStyle = dark ? '#EDEAE2' : '#14130F';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('Contrast & UI Preview', 96, 976);

  const btnRatio = contrastRatio(readableOn(roles.primary), roles.primary).toFixed(2);
  ctx.font = '20px monospace';
  ctx.fillStyle = dark ? '#A8A59C' : '#5E5B52';
  ctx.fillText(`Primary button text contrast: ${btnRatio}:1`, 96, 1024);

  ctx.fillStyle = roles.primary;
  ctx.fillRect(96, 1068, 260, 64);
  ctx.fillStyle = readableOn(roles.primary);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Primary Action', 132, 1108);

  ctx.fillStyle = roles.accent;
  ctx.fillRect(380, 1068, 220, 64);
  ctx.fillStyle = readableOn(roles.accent);
  ctx.fillText('Accent Badge', 416, 1108);

  const slug = String(name || 'palette').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `${slug}-style-guide.png`;
  link.click();
}
