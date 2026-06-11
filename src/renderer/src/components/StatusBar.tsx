import React from 'react';
import type { ScanProgress, CleanProgress } from '@shared/types';
import type { AppState } from '../hooks/useDevClean';

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

interface Props {
  appState: AppState;
  folderCount: number;
  selectedCount: number;
  totalFoundBytes: number;
  totalSelectedBytes: number;
  scanProgress: ScanProgress | null;
  cleanProgress: CleanProgress | null;
  onSelectAllSafe: () => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onClean: () => void;
  onScan: () => void;
  rootDir: string | null;
}

export function StatusBar({
  appState,
  folderCount,
  selectedCount,
  totalFoundBytes,
  totalSelectedBytes,
  scanProgress,
  cleanProgress,
  onSelectAllSafe,
  onSelectAll,
  onClearSelection,
  onClean,
  onScan,
  rootDir,
}: Props) {
  const isReady = appState === 'ready' || appState === 'sizing';
  const isCleaning = appState === 'cleaning';

  return (
    <footer className="shrink-0 border-t border-border bg-bg-secondary px-4 h-12 flex items-center gap-3">
      {/* Left: stats */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {appState === 'scanning' && scanProgress && (
          <span className="text-xs text-text-secondary font-mono animate-pulse-slow">
            Scanning… found <span className="text-text-primary">{scanProgress.found}</span>
          </span>
        )}
        {appState === 'sizing' && (
          <span className="text-xs text-text-secondary animate-pulse-slow">
            Calculating sizes…
          </span>
        )}
        {isCleaning && cleanProgress && (
          <span className="text-xs text-text-secondary font-mono">
            Cleaning {cleanProgress.done + 1}/{cleanProgress.total}…
          </span>
        )}
        {isReady && folderCount > 0 && (
          <>
            <span className="text-xs text-text-muted">
              <span className="text-text-primary font-medium">{folderCount}</span> folders &middot;{' '}
              <span className="text-text-primary font-medium font-mono">{formatBytes(totalFoundBytes)}</span> total
            </span>
            {selectedCount > 0 && (
              <span className="text-xs text-green-400 font-mono font-medium">
                {formatBytes(totalSelectedBytes)} selected
              </span>
            )}
          </>
        )}
        {appState === 'done' && (
          <span className="text-xs text-green-400 font-medium">
            ✓ Done! Remaining: {folderCount} folders
          </span>
        )}
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2 shrink-0">
        {isReady && folderCount > 0 && (
          <>
            <button
              onClick={onSelectAllSafe}
              className="px-3 py-1 text-xs rounded-md border border-border text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
            >
              Select All Safe
            </button>
            {selectedCount > 0 && (
              <>
                <button
                  onClick={onClearSelection}
                  className="px-2 py-1 text-xs text-text-muted hover:text-text-secondary transition-colors"
                >
                  Clear
                </button>
                <button
                  onClick={onClean}
                  className="px-4 py-1.5 text-xs rounded-lg bg-accent hover:bg-accent-hover text-white font-medium transition-colors"
                >
                  Clean {selectedCount} {selectedCount === 1 ? 'Folder' : 'Folders'}
                </button>
              </>
            )}
          </>
        )}
        {(appState === 'idle' || appState === 'done') && rootDir && (
          <button
            onClick={onScan}
            className="px-4 py-1.5 text-xs rounded-lg bg-accent hover:bg-accent-hover text-white font-medium transition-colors"
          >
            {appState === 'done' ? 'Scan Again' : 'Scan'}
          </button>
        )}
      </div>
    </footer>
  );
}
