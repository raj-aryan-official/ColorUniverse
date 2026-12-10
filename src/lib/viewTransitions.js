import { flushSync } from 'react-dom';

export function familyTransitionName(slug) {
  const safe = String(slug ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
  return safe ? `cu-family-${safe}` : undefined;
}

export function navigateWithViewTransition(navigate, to, reduceMotion = false) {
  const canVt =
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    !reduceMotion;

  if (!canVt) {
    navigate(to);
    return;
  }

  document.startViewTransition(() => {
    flushSync(() => {
      navigate(to, { state: { viewTransitioned: true } });
    });
  });
}
