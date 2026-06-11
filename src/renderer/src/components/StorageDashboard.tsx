import React, { useMemo } from 'react';
import type { ScannedFolder, FolderType } from '@shared/types';

const TYPE_META: Record<FolderType, { label: string; color: string }> = {
  node_modules:  { label: 'node_modules', color: '#f97316' },
  next_build:    { label: '.next',        color: '#a8a8a8' },
  nuxt_build:    { label: '.nuxt',        color: '#00dc82' },
  cache:         { label: 'Cache',        color: '#eab308' },
  turbo_cache:   { label: '.turbo',       color: '#ef4444' },
  parcel_cache:  { label: '.parcel',      color: '#f59e0b' },
  sveltekit:     { label: '.svelte-kit',  color: '#ff3e00' },
  dist:          { label: 'dist/',        color: '#6366f1' },
  build:         { label: 'build/',       color: '#8b5cf6' },
  pycache:       { label: '__pycache__',  color: '#3b82f6' },
  pytest_cache:  { label: '.pytest',      color: '#60a5fa' },
  derived_data:  { label: 'DerivedData',  color: '#14b8a6' },
  gradle:        { label: '.gradle',      color: '#02d26b' },
  cargo_target:  { label: 'target/',      color: '#ce422b' },
  vercel_output: { label: '.vercel',      color: '#cccccc' },
};

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 3);
  return `${(bytes / Math.pow(1024, i)).toFixed(i >= 2 ? 1 : 0)} ${units[i]}`;
}

interface TypeGroup {
  type: FolderType;
  folders: ScannedFolder[];
  totalBytes: number;
  ids: string[];
}

interface Props {
  folders: ScannedFolder[];
  selected: Set<string>;
  activeFilter: FolderType | null;
  onSelectType: (ids: string[]) => void;
  onDeselectType: (ids: string[]) => void;
  onFilterType: (type: FolderType | null) => void;
}

export function StorageDashboard({
  folders,
  selected,
  activeFilter,
  onSelectType,
  onDeselectType,
  onFilterType,
}: Props) {
  const groups = useMemo<TypeGroup[]>(() => {
    const map = new Map<FolderType, ScannedFolder[]>();
    for (const f of folders) {
      const arr = map.get(f.type) ?? [];
      arr.push(f);
      map.set(f.type, arr);
    }
    return Array.from(map.entries())
      .map(([type, fs]) => ({
        type,
        folders: fs,
        totalBytes: fs.reduce((s, f) => s + Math.max(0, f.sizeBytes), 0),
        ids: fs.map((f) => f.id),
      }))
      .sort((a, b) => b.totalBytes - a.totalBytes);
  }, [folders]);

  const grandTotal = useMemo(
    () => folders.reduce((s, f) => s + Math.max(0, f.sizeBytes), 0),
    [folders],
  );

  const totalSelected = useMemo(
    () => folders.filter((f) => selected.has(f.id)).reduce((s, f) => s + Math.max(0, f.sizeBytes), 0),
    [folders, selected],
  );

  if (groups.length === 0) return null;

  return (
    <div className="shrink-0 border-b border-border bg-bg-secondary px-4 pt-3 pb-2 animate-fade-in">
      {/* Summary stats */}
      <div className="flex items-center gap-4 mb-3">
        <div className="text-xs text-text-muted">
          <span className="text-text-primary font-bold font-mono text-base">{formatBytes(grandTotal)}</span>
          <span className="ml-1">reclaimable</span>
        </div>
        <div className="w-px h-3 bg-border" />
        <div className="text-xs text-text-muted">
          <span className="text-text-primary font-medium">{folders.length}</span> artifacts,{' '}
          <span className="text-text-primary font-medium">{groups.length}</span> types
        </div>
        {totalSelected > 0 && (
          <>
            <div className="w-px h-3 bg-border" />
            <div className="text-xs text-green-400 font-mono font-medium">
              {formatBytes(totalSelected)} selected
            </div>
          </>
        )}
        {activeFilter && (
          <>
            <div className="w-px h-3 bg-border" />
            <button
              onClick={() => onFilterType(null)}
              className="text-xs text-text-muted hover:text-text-primary flex items-center gap-1 transition-colors"
            >
              <span
                className="inline-block w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: TYPE_META[activeFilter]?.color }}
              />
              Filtering: {TYPE_META[activeFilter]?.label}
              <span className="ml-1 text-text-muted">✕</span>
            </button>
          </>
        )}
      </div>

      {/* Type cards (scrollable row) */}
      <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {groups.map((g) => {
          const meta = TYPE_META[g.type];
          const allSel = g.ids.every((id) => selected.has(id));
          const someSel = g.ids.some((id) => selected.has(id));
          const isFiltered = activeFilter === g.type;
          const pct = grandTotal > 0 ? (g.totalBytes / grandTotal) * 100 : 0;
          const stillSizing = g.folders.some((f) => f.sizeBytes === -1);

          return (
            <div
              key={g.type}
              className={`
                shrink-0 rounded-lg border px-3 pt-2.5 pb-2 min-w-[128px] relative
                transition-all duration-150
                ${isFiltered ? 'ring-1' : ''}
              `}
              style={{
                borderColor: (allSel || someSel || isFiltered) ? meta.color + '55' : '#262626',
                backgroundColor: isFiltered
                  ? meta.color + '18'
                  : allSel
                  ? meta.color + '10'
                  : someSel
                  ? meta.color + '08'
                  : '#1a1a1a',
                ['--tw-ring-color' as string]: meta.color + '55',
              }}
            >
              {/* Type name */}
              <div
                className="text-[11px] font-mono font-semibold mb-1 truncate flex items-center gap-1"
                style={{ color: meta.color }}
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: meta.color }}
                />
                {meta.label}
                {allSel && <span className="ml-auto text-[9px]">✓</span>}
              </div>

              {/* Size */}
              <div className="text-sm font-bold font-mono text-text-primary mb-0.5">
                {stillSizing ? (
                  <span className="inline-block w-10 h-3.5 rounded shimmer" />
                ) : (
                  formatBytes(g.totalBytes)
                )}
              </div>

              {/* Count */}
              <div className="text-[11px] text-text-muted mb-2">
                {g.folders.length} {g.folders.length === 1 ? 'folder' : 'folders'}
              </div>

              {/* Bar */}
              <div className="h-0.5 rounded-full bg-bg-hover overflow-hidden mb-2.5">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(pct, 3)}%`, backgroundColor: meta.color, opacity: 0.65 }}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-1.5">
                <button
                  onClick={() => allSel ? onDeselectType(g.ids) : onSelectType(g.ids)}
                  className="text-[10px] px-1.5 py-0.5 rounded border transition-colors"
                  style={{
                    borderColor: meta.color + '40',
                    color: allSel ? meta.color : '#71717a',
                  }}
                  title={allSel ? 'Deselect all' : 'Select all'}
                >
                  {allSel ? '−' : '+'}All
                </button>
                <button
                  onClick={() => onFilterType(isFiltered ? null : g.type)}
                  className="text-[10px] px-1.5 py-0.5 rounded border transition-colors"
                  style={{
                    borderColor: isFiltered ? meta.color + '60' : '#333',
                    color: isFiltered ? meta.color : '#71717a',
                    backgroundColor: isFiltered ? meta.color + '15' : 'transparent',
                  }}
                  title={isFiltered ? 'Clear filter' : 'Filter table to this type'}
                >
                  {isFiltered ? '✕' : '⌕'} Filter
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
