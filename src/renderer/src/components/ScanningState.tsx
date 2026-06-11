import React, { useEffect, useRef, useState } from 'react';
import type { ScanProgress } from '@shared/types';

interface Props {
  progress: ScanProgress | null;
  isSizing: boolean;
}

export function ScanningState({ progress, isSizing }: Props) {
  const [displayCount, setDisplayCount] = useState(0);
  const [prevCount, setPrevCount] = useState(0);
  const [bump, setBump] = useState(false);
  const rafRef = useRef<number>(0);

  // Smoothly animate the counter
  useEffect(() => {
    const target = progress?.found ?? 0;
    if (target === prevCount) return;

    const start = prevCount;
    const diff = target - start;
    const duration = Math.min(300, diff * 40);
    const startTime = performance.now();

    cancelAnimationFrame(rafRef.current);

    function step(now: number) {
      const t = Math.min((now - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      setDisplayCount(Math.round(start + diff * ease));
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setPrevCount(target);
        setBump(true);
        setTimeout(() => setBump(false), 300);
      }
    }
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [progress?.found]);

  const pathParts = progress?.currentPath?.split('/').filter(Boolean) ?? [];
  const shortPath = pathParts.slice(-4).join('/');

  return (
    <div className="flex-1 flex flex-col items-center justify-center relative overflow-hidden bg-bg-primary">

      {/* Scan beam — a thin gradient line sweeping down */}
      <div className="scan-beam" />

      {/* Radial glow behind counter */}
      <div
        className="absolute w-64 h-64 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)',
          filter: 'blur(20px)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center gap-2">
        {isSizing ? (
          <>
            {/* Sizing state */}
            <div className="flex gap-1 mb-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-accent"
                  style={{ animation: `sizing-dot 1.2s ease-in-out ${i * 0.15}s infinite` }}
                />
              ))}
            </div>
            <p className="text-sm font-medium text-text-primary">Calculating sizes</p>
            <p className="text-xs text-text-muted mt-1">Running disk usage analysis…</p>
          </>
        ) : (
          <>
            {/* Big counter */}
            <div
              className={`font-mono font-bold text-text-primary select-none transition-transform duration-150 ${bump ? 'scale-110' : 'scale-100'}`}
              style={{ fontSize: '72px', lineHeight: 1, letterSpacing: '-2px' }}
            >
              {displayCount}
            </div>

            <p className="text-sm text-text-secondary mt-1 tracking-wide">
              artifact{displayCount !== 1 ? 's' : ''} found
            </p>

            {/* Horizontal divider / scan progress bar */}
            <div className="w-48 h-px bg-border mt-4 mb-3 relative overflow-hidden rounded-full">
              <div className="scan-progress-bar" />
            </div>

            {/* Current path */}
            <div className="h-5 flex items-center">
              {shortPath ? (
                <p
                  className="font-mono text-[11px] text-text-muted max-w-xs truncate animate-fade-in"
                  key={shortPath}
                >
                  /{shortPath}
                </p>
              ) : (
                <p className="text-xs text-text-muted">Starting scan…</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
