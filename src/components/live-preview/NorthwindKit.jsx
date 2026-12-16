import PropTypes from 'prop-types';

export function NwButton({ variant = 'primary', forcedState = 'normal', children, onClick, className = '' }) {
  const isDisabled = forcedState === 'disabled';
  const isHover = forcedState === 'hover';
  const isFocus = forcedState === 'focus';
  const isActive = forcedState === 'active';

  const baseStyle = {
    borderRadius: 'var(--lp-radius)',
    transition: 'background-color 250ms, color 250ms, border-color 250ms, transform 150ms',
    outline: isFocus ? '2px solid var(--lp-focus)' : undefined,
    outlineOffset: isFocus ? '2px' : undefined,
    transform: isActive ? 'scale(0.97)' : isHover ? 'translateY(-1px)' : undefined,
    opacity: isDisabled ? 0.5 : 1,
  };

  let style = { ...baseStyle };
  let tokenRole = variant === 'danger' ? 'danger' : variant === 'secondary' ? 'secondary' : 'primary';

  if (variant === 'primary') {
    style = {
      ...style,
      backgroundColor: 'var(--lp-primary)',
      color: 'var(--lp-on-primary)',
      border: 'var(--lp-border-w) solid var(--lp-primary)',
    };
  } else if (variant === 'secondary') {
    style = {
      ...style,
      backgroundColor: 'var(--lp-raised)',
      color: 'var(--lp-text)',
      border: 'var(--lp-border-w) solid var(--lp-border)',
    };
    tokenRole = 'secondary';
  } else if (variant === 'danger') {
    style = {
      ...style,
      backgroundColor: 'var(--lp-danger)',
      color: 'var(--lp-danger-ink)',
      border: 'var(--lp-border-w) solid var(--lp-danger)',
    };
  } else {
    style = {
      ...style,
      backgroundColor: 'transparent',
      color: 'var(--lp-link)',
      border: 'var(--lp-border-w) solid transparent',
    };
  }

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onClick}
      data-lp-role={tokenRole}
      data-lp-label={`Button, ${tokenRole}`}
      className={`inline-flex min-h-10 items-center justify-center px-4 py-2 text-xs font-semibold ${className}`}
      style={style}
    >
      {children}
    </button>
  );
}

NwButton.propTypes = {
  variant: PropTypes.oneOf(['primary', 'secondary', 'ghost', 'danger']),
  forcedState: PropTypes.string,
  children: PropTypes.node.isRequired,
  onClick: PropTypes.func,
  className: PropTypes.string,
};

export function NwCard({ children, className = '', raised = false }) {
  return (
    <div
      data-lp-surface={raised ? 'raised' : 'surface'}
      data-lp-label={raised ? 'Panel, raised' : 'Card, surface'}
      className={className}
      style={{
        backgroundColor: raised ? 'var(--lp-raised)' : 'var(--lp-surface)',
        borderColor: 'var(--lp-border)',
        borderWidth: 'var(--lp-border-w)',
        borderStyle: 'solid',
        borderRadius: 'var(--lp-radius)',
        padding: 'var(--lp-pad)',
        boxShadow: 'var(--lp-shadow)',
        transition: 'background-color 300ms, border-color 300ms',
      }}
    >
      {children}
    </div>
  );
}

NwCard.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  raised: PropTypes.bool,
};

export function NwBadge({ role = 'primary', children }) {
  return (
    <span
      data-lp-role={role}
      data-lp-label={`Badge, ${role}`}
      className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium"
      style={{
        backgroundColor: `var(--lp-${role})`,
        color: `var(--lp-${role}-ink)`,
        borderRadius: '999px',
        transition: 'background-color 300ms, color 300ms',
      }}
    >
      {children}
    </span>
  );
}

NwBadge.propTypes = {
  role: PropTypes.string,
  children: PropTypes.node.isRequired,
};

export function NwAlert({ role = 'info', title, body }) {
  return (
    <div
      data-lp-role={role}
      data-lp-label={`Alert, ${role}`}
      className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs"
      style={{
        backgroundColor: 'var(--lp-raised)',
        borderLeft: `4px solid var(--lp-${role})`,
        borderRadius: 'var(--lp-radius-sm)',
        color: 'var(--lp-text)',
      }}
    >
      <div>
        <p className="font-semibold">{title}</p>
        <p style={{ color: 'var(--lp-muted)' }}>{body}</p>
      </div>
      <NwBadge role={role}>{role}</NwBadge>
    </div>
  );
}

NwAlert.propTypes = {
  role: PropTypes.string,
  title: PropTypes.string.isRequired,
  body: PropTypes.string.isRequired,
};

export function NwInput({ label, value, placeholder, state = 'default', onChange }) {
  const isErr = state === 'error';
  const isDisabled = state === 'disabled';
  const isFocus = state === 'focus';
  return (
    <label className="block space-y-1 text-xs">
      <span data-lp-surface="text" data-lp-label="Label, text" className="block font-medium" style={{ color: 'var(--lp-text)' }}>
        {label}
      </span>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        disabled={isDisabled}
        onChange={onChange}
        data-lp-surface={isErr ? undefined : 'border'}
        data-lp-role={isErr ? 'danger' : undefined}
        data-lp-label={isErr ? 'Input error, danger' : 'Input, border'}
        className="min-h-10 w-full px-3 text-xs"
        style={{
          backgroundColor: 'var(--lp-surface)',
          color: 'var(--lp-text)',
          borderWidth: 'var(--lp-border-w)',
          borderStyle: 'solid',
          borderColor: isErr ? 'var(--lp-danger)' : isFocus ? 'var(--lp-focus)' : 'var(--lp-border)',
          borderRadius: 'var(--lp-radius-sm)',
          outline: isFocus ? '2px solid var(--lp-focus)' : 'none',
          opacity: isDisabled ? 0.5 : 1,
        }}
      />
      {isErr && (
        <span data-lp-role="danger" data-lp-label="Error text, danger" className="block text-xs" style={{ color: 'var(--lp-danger)' }}>
          Enter a valid value before saving.
        </span>
      )}
    </label>
  );
}

NwInput.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string,
  placeholder: PropTypes.string,
  state: PropTypes.string,
  onChange: PropTypes.func,
};

export function NwBarChart() {
  const bars = [
    { label: 'Mon', val: 48, c: 'var(--lp-c1)' },
    { label: 'Tue', val: 76, c: 'var(--lp-c2)' },
    { label: 'Wed', val: 62, c: 'var(--lp-c3)' },
    { label: 'Thu', val: 92, c: 'var(--lp-c4)' },
    { label: 'Fri', val: 58, c: 'var(--lp-c5)' },
    { label: 'Sat', val: 84, c: 'var(--lp-c6)' },
  ];
  return (
    <svg viewBox="0 0 260 110" className="h-28 w-full" role="img" aria-label="Weekly output bar chart">
      {bars.map((b, i) => {
        const x = 10 + i * 41;
        const h = Math.round((b.val / 100) * 76);
        return (
          <g key={b.label}>
            <rect
              x={x}
              y={84 - h}
              width="28"
              height={h}
              rx="4"
              fill={b.c}
              data-lp-role={i === 0 ? 'primary' : i === 1 ? 'secondary' : i === 2 ? 'accent' : undefined}
              data-lp-label={`Chart bar ${i + 1}`}
            />
            <text x={x + 14} y="102" textAnchor="middle" fontSize="11" fill="var(--lp-muted)">
              {b.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function NwLineChart() {
  return (
    <svg viewBox="0 0 260 110" className="h-28 w-full" role="img" aria-label="Release velocity line chart">
      <line x1="10" y1="88" x2="250" y2="88" stroke="var(--lp-divider)" strokeWidth="1" />
      <polyline
        fill="none"
        stroke="var(--lp-c1)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="14,74 58,56 102,62 146,34 190,42 246,20"
        data-lp-role="primary"
        data-lp-label="Line series, primary"
      />
      <polyline
        fill="none"
        stroke="var(--lp-c2)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points="14,80 58,72 102,68 146,52 190,56 246,44"
        data-lp-role="secondary"
        data-lp-label="Line series, secondary"
      />
    </svg>
  );
}

export function NwDonutChart() {
  const segs = [
    { dash: '70 180', offset: 0, c: 'var(--lp-c1)' },
    { dash: '52 180', offset: -70, c: 'var(--lp-c2)' },
    { dash: '38 180', offset: -122, c: 'var(--lp-c3)' },
    { dash: '20 180', offset: -160, c: 'var(--lp-c4)' },
  ];
  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24 shrink-0" role="img" aria-label="Allocation donut chart">
      {segs.map((s, idx) => (
        <circle
          key={idx}
          cx="50"
          cy="50"
          r="28.6"
          fill="none"
          stroke={s.c}
          strokeWidth="14"
          strokeDasharray={s.dash}
          strokeDashoffset={s.offset}
          transform="rotate(-90 50 50)"
        />
      ))}
    </svg>
  );
}
