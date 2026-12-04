import { useEffect, useState } from 'react';

function format(seconds) {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);

  return minutes > 0 ? `${minutes}m ${total % 60}s` : `${total}s`;
}

/**
 * Time a task has been running for, or took.
 *
 * The server measures it (`elapsed`, seconds): the browser's clock may be
 * off from the server's. While the task runs, the seconds since the last
 * value from the server are counted here and added to it.
 */
export default function ElapsedTime({ elapsed, running, className }) {
  const [since, setSince] = useState(() => Date.now());
  const [now, setNow] = useState(since);

  // A new value from the server: count from it
  useEffect(() => {
    const t = Date.now();
    setSince(t);
    setNow(t);
  }, [elapsed]);

  useEffect(() => {
    if (!running) {
      return undefined;
    }

    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  if (elapsed === null || elapsed === undefined) {
    return null;
  }

  const counted = running ? (now - since) / 1000 : 0;
  return <span className={className}>{format(elapsed + counted)}</span>;
}
