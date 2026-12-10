# Color Universe Typography System

Only three typefaces are allowed across the entire application, self-hosted via `@fontsource-variable/*` with metric-matched fallback `@font-face` declarations to hold CLS under `0.02`:

1. **Fraunces Variable** (`'Fraunces Variable', 'Fraunces Fallback', Georgia, serif`) — Display & headings (`h1`, `h2`, `h3`, `.font-display`). Optical sizing (`font-optical-sizing: auto`) enabled.
2. **Instrument Sans Variable** (`'Instrument Sans Variable', 'Instrument Sans Fallback', system-ui, sans-serif`) — UI, body copy, buttons, labels.
3. **JetBrains Mono Variable** (`'JetBrains Mono Variable', ui-monospace, monospace`) — Data, HEX/RGB/HSL/OKLCH values, tokens, counts, step numbers, keyboard hints (`font-variant-numeric: tabular-nums`).

## Type Table

| Element / Role | Font Family | Weight (Light / Dark) | Size | Line Height | Tracking |
| --- | --- | --- | --- | --- | --- |
| Hero Display (`h1`) | Fraunces Variable | `490` / `470` | `clamp(3rem, 7vw, 6rem)` | `0.95` | `-0.02em` / `+0.005em` |
| Page Title (`h1`) | Fraunces Variable | `490` / `470` | `2.25rem–3rem` | `1.05` | `-0.015em` / `+0.005em` |
| Section Heading (`h2`) | Fraunces Variable | `490` / `470` | `1.375rem–2.25rem` | `1.1` | `-0.01em` / `+0.005em` |
| Card Heading (`h3`) | Fraunces Variable | `490` / `470` | `1.125rem–1.375rem` | `1.2` | `0` / `+0.005em` |
| Body Copy | Instrument Sans Variable | `400` | `1rem` (`16px`, `15px` compact) | `1.5` | `normal` |
| UI Button / Control | Instrument Sans Variable | `500`–`600` | `0.875rem` (`14px`) | `1.25` | `normal` |
| Caption / Chip Label | Instrument Sans Variable | `500`–`600` | `0.75rem` (`12px` min) | `1.35` | `normal` |
| Color Code / Metric | JetBrains Mono Variable | `500`–`700` | `0.75rem–0.875rem` (`>=12px`) | `1.3` | `tabular-nums` |

## Hard Rules
- Minimum font size anywhere is `12px` (`text-xs`).
- Never introduce a fourth font family or `Poppins`.
- Dark mode lowers display heading weight (`490 -> 470`) and adds `0.005em` letter-spacing so strokes do not bloom on dark surfaces.
