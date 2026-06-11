import React, { useState, useCallback, useEffect } from 'react';
import { useDevClean } from './hooks/useDevClean';
import { Header } from './components/Header';
import { ScanningState } from './components/ScanningState';
import { StorageDashboard } from './components/StorageDashboard';
import { ScanResults } from './components/ScanResults';
import { StatusBar } from './components/StatusBar';
import { ConfirmModal } from './components/ConfirmModal';
import type { FolderType } from '@shared/types';

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`;
}

export default function App() {
  const dc = useDevClean();
  const [showConfirm, setShowConfirm] = useState(false);
  const [activeTypeFilter, setActiveTypeFilter] = useState<FolderType | null>(null);

  // Auto-scan home dir on launch
  useEffect(() => {
    window.devClean.getHomeDir().then((home) => dc.startScan(home));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clear filter when a new scan starts
  useEffect(() => {
    if (dc.appState === 'scanning') setActiveTypeFilter(null);
  }, [dc.appState]);

  const handleScan = useCallback(() => {
    if (dc.rootDir) dc.startScan(dc.rootDir);
  }, [dc]);

  const handleConfirmClean = useCallback((permanent: boolean) => {
    setShowConfirm(false);
    dc.cleanSelected(permanent);
  }, [dc]);

  const handleSelectType = useCallback((ids: string[]) => {
    ids.forEach((id) => { if (!dc.selected.has(id)) dc.toggleSelect(id); });
  }, [dc]);

  const handleDeselectType = useCallback((ids: string[]) => {
    ids.forEach((id) => { if (dc.selected.has(id)) dc.toggleSelect(id); });
  }, [dc]);

  const handleFilterType = useCallback((type: FolderType | null) => {
    setActiveTypeFilter((prev) => (prev === type ? null : type));
  }, []);

  const visibleFolders = activeTypeFilter
    ? dc.folders.filter((f) => f.type === activeTypeFilter)
    : dc.folders;

  const isScanning = dc.appState === 'scanning';
  const isSizing   = dc.appState === 'sizing';
  const hasResults = dc.folders.length > 0 &&
    (dc.appState === 'ready' || dc.appState === 'done' || dc.appState === 'sizing' || dc.appState === 'cleaning');

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-bg-primary text-text-primary">
      <Header
        rootDir={dc.rootDir}
        onReset={dc.reset}
        isScanning={isScanning}
      />

      {dc.error && (
        <div className="px-4 py-2 bg-red-900/20 border-b border-red-800/30 text-red-400 text-xs font-mono">
          Error: {dc.error}
        </div>
      )}

      {dc.lastCleanResult && dc.appState === 'done' && (
        <div className="clean-success-banner px-4 py-2 border-b border-green-800/30 text-green-400 text-xs flex items-center gap-2">
          <span>✓</span>
          <span>
            Freed <strong>{dc.lastCleanResult.freedHuman}</strong> — moved{' '}
            <strong>{dc.lastCleanResult.cleaned.length}</strong> folder{dc.lastCleanResult.cleaned.length !== 1 ? 's' : ''} to Trash
            {dc.lastCleanResult.failed.length > 0 && (
              <span className="text-amber-400 ml-2">
                ({dc.lastCleanResult.failed.length} failed)
              </span>
            )}
          </span>
        </div>
      )}

      <main className="flex-1 flex flex-col min-h-0">
        {(isScanning || (isSizing && !hasResults)) && (
          <ScanningState progress={dc.scanProgress} isSizing={isSizing} />
        )}

        {hasResults && (
          <>
            <StorageDashboard
              folders={dc.folders}
              selected={dc.selected}
              activeFilter={activeTypeFilter}
              onSelectType={handleSelectType}
              onDeselectType={handleDeselectType}
              onFilterType={handleFilterType}
            />

            {(isSizing || isScanning) && (
              <div className="px-4 py-1.5 border-b border-border bg-bg-secondary flex items-center gap-2 text-xs text-text-muted">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                {isSizing ? 'Calculating sizes…' : `Scanning… ${dc.scanProgress?.found ?? 0} found`}
              </div>
            )}

            <ScanResults
              folders={visibleFolders}
              selected={dc.selected}
              deletingPaths={dc.deletingPaths}
              onToggle={dc.toggleSelect}
              onSelectAll={dc.selectAll}
              onClearSelection={dc.clearSelection}
              activeFilter={activeTypeFilter}
              onClearFilter={() => setActiveTypeFilter(null)}
            />
          </>
        )}

        {/* Nothing found after scan */}
        {dc.appState === 'ready' && dc.folders.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-text-muted animate-fade-in">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="#22c55e" strokeWidth="1.5" />
              <path d="M8 12l3 3 5-5" stroke="#22c55e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="text-sm font-medium text-green-400">All clean!</p>
            <p className="text-xs">No regenerable artifacts found in this directory.</p>
          </div>
        )}
      </main>

      <StatusBar
        appState={dc.appState}
        folderCount={dc.folders.length}
        selectedCount={dc.selected.size}
        totalFoundBytes={dc.totalFoundBytes}
        totalSelectedBytes={dc.totalSelectedBytes}
        scanProgress={dc.scanProgress}
        cleanProgress={dc.cleanProgress}
        onSelectAllSafe={dc.selectAllSafe}
        onSelectAll={dc.selectAll}
        onClearSelection={dc.clearSelection}
        onClean={() => setShowConfirm(true)}
        onScan={handleScan}
        rootDir={dc.rootDir}
      />

      {showConfirm && (
        <ConfirmModal
          count={dc.selected.size}
          totalSize={formatBytes(dc.totalSelectedBytes)}
          onConfirm={handleConfirmClean}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </div>
  );
}
