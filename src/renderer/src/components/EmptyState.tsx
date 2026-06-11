import React from 'react';

interface Props {
  rootDir: string | null;
  onSelectDirectory: () => void;
  onScan: () => void;
}

export function EmptyState({ rootDir, onSelectDirectory, onScan }: Props) {
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-6 animate-fade-in">
      <div className="w-20 h-20 rounded-2xl bg-bg-tertiary border border-border flex items-center justify-center">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path
            d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h4l2 3h8a2 2 0 012 2v9a2 2 0 01-2 2z"
            stroke="#6366f1"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12 10v6M9 13l3-3 3 3" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="text-center">
        <h2 className="text-lg font-semibold text-text-primary mb-1">Clean your dev workspace</h2>
        <p className="text-sm text-text-secondary max-w-xs leading-relaxed">
          Find and remove <span className="text-text-primary font-mono text-xs">node_modules</span>,{' '}
          <span className="text-text-primary font-mono text-xs">.next</span>, caches, and build
          artifacts — safely moved to Trash.
        </p>
      </div>

      <div className="flex items-center gap-3">
        {rootDir ? (
          <button
            onClick={onScan}
            className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors"
          >
            Scan Directory
          </button>
        ) : (
          <button
            onClick={onSelectDirectory}
            className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors"
          >
            Open a Folder to Scan
          </button>
        )}
      </div>

      <div className="flex gap-6 text-xs text-text-muted">
        {(['node_modules', '.next', '.cache', 'dist', '__pycache__', 'DerivedData'] as const).map((name) => (
          <span key={name} className="font-mono">{name}</span>
        ))}
      </div>
    </div>
  );
}
