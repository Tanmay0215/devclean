import React, { useMemo } from 'react';
import type { ScannedFolder, FolderType } from '@shared/types';
import { FolderRow } from './FolderRow';

interface Props {
  folders: ScannedFolder[];
  selected: Set<string>;
  deletingPaths: Set<string>;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  activeFilter: FolderType | null;
  onClearFilter: () => void;
}

const TYPE_ORDER: FolderType[] = [
  'node_modules', 'next_build', 'nuxt_build', 'sveltekit',
  'cache', 'turbo_cache', 'parcel_cache',
  'dist', 'build',
  'pycache', 'pytest_cache',
  'derived_data', 'gradle', 'cargo_target', 'vercel_output',
];

export function ScanResults({ folders, selected, deletingPaths, onToggle, onSelectAll, onClearSelection, activeFilter, onClearFilter }: Props) {
  const sorted = useMemo(
    () =>
      [...folders].sort((a, b) => {
        const ta = TYPE_ORDER.indexOf(a.type);
        const tb = TYPE_ORDER.indexOf(b.type);
        if (ta !== tb) return ta - tb;
        return b.sizeBytes - a.sizeBytes;
      }),
    [folders],
  );

  const allSelected = folders.length > 0 && selected.size === folders.length;
  const someSelected = selected.size > 0 && !allSelected;

  const headerCheckbox = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (headerCheckbox.current) {
      headerCheckbox.current.indeterminate = someSelected;
    }
  }, [someSelected]);

  return (
    <div className="flex-1 overflow-auto animate-fade-in">
      {activeFilter && (
        <div className="px-4 py-1.5 bg-bg-tertiary border-b border-border flex items-center gap-2 text-xs text-text-muted">
          <span>Showing {folders.length} {folders.length === 1 ? 'result' : 'results'} filtered by type</span>
          <button onClick={onClearFilter} className="ml-auto text-text-muted hover:text-text-primary transition-colors">
            Clear filter ✕
          </button>
        </div>
      )}
      <table className="w-full border-collapse">
        <thead className="sticky top-0 bg-bg-primary border-b border-border z-10">
          <tr>
            <th className="w-10 px-3 py-2.5 text-left">
              <input
                ref={headerCheckbox}
                type="checkbox"
                className="custom-checkbox"
                checked={allSelected}
                onChange={() => (allSelected ? onClearSelection() : onSelectAll())}
              />
            </th>
            <th className="px-2 py-2.5 text-left text-[11px] font-medium text-text-muted uppercase tracking-wide w-[140px]">
              Project
            </th>
            <th className="px-2 py-2.5 text-left text-[11px] font-medium text-text-muted uppercase tracking-wide">
              Type
            </th>
            <th className="px-2 py-2.5 text-left text-[11px] font-medium text-text-muted uppercase tracking-wide">
              Path
            </th>
            <th className="px-3 py-2.5 text-right text-[11px] font-medium text-text-muted uppercase tracking-wide w-24">
              Size
            </th>
            <th className="px-3 py-2.5 text-center text-[11px] font-medium text-text-muted uppercase tracking-wide w-10">
              Safe
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((folder) => (
            <FolderRow
              key={folder.id}
              folder={folder}
              selected={selected.has(folder.id)}
              isDeleting={deletingPaths.has(folder.path)}
              onToggle={onToggle}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
