import PropTypes from 'prop-types';

export function SkBlock({ className = '', style = {}, index = 0 }) {
  return (
    <div
      aria-hidden="true"
      className={`cu-sk ${className}`}
      style={{ '--sk-i': index, ...style }}
    />
  );
}

SkBlock.propTypes = {
  className: PropTypes.string,
  style: PropTypes.object,
  index: PropTypes.number,
};

export function SkLine({ width = '78%', height = '1rem', className = '', index = 0 }) {
  return (
    <div
      aria-hidden="true"
      className={`cu-sk rounded ${className}`}
      style={{ width, height, '--sk-i': index }}
    />
  );
}

SkLine.propTypes = {
  width: PropTypes.string,
  height: PropTypes.string,
  className: PropTypes.string,
  index: PropTypes.number,
};

export function SkCircle({ size = 32, className = '', index = 0 }) {
  return (
    <div
      aria-hidden="true"
      className={`cu-sk rounded-full shrink-0 ${className}`}
      style={{ width: `${size}px`, height: `${size}px`, '--sk-i': index }}
    />
  );
}

SkCircle.propTypes = {
  size: PropTypes.number,
  className: PropTypes.string,
  index: PropTypes.number,
};

export function LoadingRegion({ busy = true, label = 'page', children }) {
  return (
    <div aria-busy={busy}>
      <span role="status" className="sr-only">
        {busy ? `Loading ${label}` : 'Loaded'}
      </span>
      {children}
    </div>
  );
}

LoadingRegion.propTypes = {
  busy: PropTypes.bool,
  label: PropTypes.string,
  children: PropTypes.node,
};
