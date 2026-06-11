import React, { memo, useCallback } from 'react';
import type { ScannedFolder } from '@shared/types';
import { TypeBadge } from './TypeBadge';

interface Props {
  folder: ScannedFolder;
  selected: boolean;
  isDeleting: boolean;
  onToggle: (id: string) => void;
}

function relativePath(folderPath: string, projectRoot: string): string {
  if (folderPath.startsWith(projectRoot)) {
    return folderPath.slice(projectRoot.length + 1) || folderPath;
  }
  return folderPath;
}

export const FolderRow = memo(function FolderRow({ folder, selected, isDeleting, onToggle }: Props) {
  const rel = relativePath(folder.path, folder.projectRoot);

  const openInFinder = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      window.devClean.revealInFinder(folder.projectRoot);
    },
    [folder.projectRoot],
  );

  return (
    <tr
      className={`result-row border-b border-border transition-colors
        ${selected ? 'selected' : ''}
        ${isDeleting ? 'row-deleting' : 'cursor-pointer'}
      `}
      onClick={isDeleting ? undefined : () => onToggle(folder.id)}
    >
      {/* Checkbox */}
      <td className="w-10 px-3 py-2.5">
        <input
          type="checkbox"
          className="custom-checkbox"
          checked={selected}
          disabled={isDeleting}
          onChange={() => onToggle(folder.id)}
          onClick={(e) => e.stopPropagation()}
        />
      </td>

      {/* Project + open link */}
      <td className="px-2 py-2.5 w-[160px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-mono text-xs text-text-secondary truncate" title={folder.projectRoot}>
            {folder.projectName}
          </span>
          <button
            onClick={openInFinder}
            title={`Reveal in Finder: ${folder.projectRoot}`}
            className="shrink-0 finder-link-btn"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
              <path
                d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </td>

      {/* Type badge */}
      <td className="px-2 py-2.5">
        <TypeBadge type={folder.type} />
      </td>

      {/* Relative path */}
      <td className="px-2 py-2.5">
        <span className="font-mono text-xs text-text-secondary truncate block max-w-[320px]" title={folder.path}>
          {rel}
        </span>
      </td>

      {/* Size */}
      <td className="px-3 py-2.5 text-right w-24">
        {isDeleting ? (
          <span className="text-xs text-red-400/60 font-mono animate-pulse">removing…</span>
        ) : folder.sizeBytes === -1 ? (
          <span className="inline-block w-16 h-3 rounded shimmer" />
        ) : (
          <span
            className={`font-mono text-xs font-medium ${
              folder.sizeBytes > 500 * 1024 * 1024
                ? 'text-red-400'
                : folder.sizeBytes > 100 * 1024 * 1024
                ? 'text-amber-400'
                : 'text-text-secondary'
            }`}
          >
            {folder.sizeHuman}
          </span>
        )}
      </td>

      {/* Safe indicator */}
      <td className="px-3 py-2.5 w-10 text-center">
        {folder.isSafe ? (
          <span className="text-green-500 text-[10px]" title="Safe to remove">✓</span>
        ) : (
          <span className="text-amber-500 text-[10px]" title="Review before removing">!</span>
        )}
      </td>
    </tr>
  );
});
