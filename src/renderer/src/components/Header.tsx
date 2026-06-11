import React from 'react';

interface Props {
  rootDir: string | null;
  onReset: () => void;
  isScanning: boolean;
}

export function Header({ rootDir, onReset, isScanning }: Props) {
  return (
    <header className="titlebar-drag flex items-center h-11 px-4 border-b border-border bg-bg-primary shrink-0">
      {/* macOS traffic lights occupy ~70px on the left */}
      <div className="w-[70px] shrink-0" />

      <div className="flex items-center gap-2 titlebar-nodrag">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-accent">
          <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="19" cy="6" r="3" fill="#6366f1" />
        </svg>
        <span className="font-semibold text-sm tracking-wide text-text-primary">DevClean</span>
      </div>

      <div className="flex-1 flex items-center justify-center titlebar-nodrag">
        {rootDir && (
          <span className="font-mono text-xs text-text-secondary truncate max-w-sm" title={rootDir}>
            {rootDir}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 titlebar-nodrag">
        {isScanning && (
          <button
            onClick={onReset}
            className="px-3 py-1 text-xs rounded-md border border-border text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
          >
            Cancel
          </button>
        )}
      </div>
    </header>
  );
}
