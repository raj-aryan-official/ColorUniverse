import { useCallback, useEffect, useRef, useState } from 'react';

export function useCopiedState(durationMs = 1200) {
  const [copiedKey, setCopiedKey] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const markCopied = useCallback(
    (key) => {
      clearTimeout(timerRef.current);
      setCopiedKey(key);
      timerRef.current = setTimeout(() => setCopiedKey(null), durationMs);
    },
    [durationMs],
  );

  return { copiedKey, markCopied };
}
