import React, { useEffect, useRef, useState } from 'react';

interface Props {
  count: number;
  totalSize: string;
  onConfirm: (permanent: boolean) => void;
  onCancel: () => void;
}

export function ConfirmModal({ count, totalSize, onConfirm, onCancel }: Props) {
  const [mode, setMode] = useState<'trash' | 'permanent'>('trash');
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    confirmBtnRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
      if (e.key === 'Enter') onConfirm(mode === 'permanent');
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel, onConfirm, mode]);

  const isPermanent = mode === 'permanent';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop animate-fade-in"
      onClick={onCancel}
    >
      <div
        className="bg-bg-secondary border border-border rounded-xl p-6 w-[440px] shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Title */}
        <div className="flex items-center gap-3 mb-5">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              isPermanent ? 'bg-red-500/10 border border-red-500/20' : 'bg-amber-500/10 border border-amber-500/20'
            }`}
          >
            {isPermanent ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <polyline points="3 6 5 6 21 6" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
                <path d="M19 6l-1 14H6L5 6" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M10 11v6M14 11v6" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
                <path d="M9 6V4h6v2" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                  stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                />
              </svg>
            )}
          </div>
          <div>
            <h3 className="font-semibold text-sm text-text-primary">
              {isPermanent ? 'Delete permanently?' : 'Move to Trash?'}
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              {isPermanent
                ? 'This cannot be undone — files will be gone forever'
                : 'Can be recovered from Finder\'s Trash'}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="bg-bg-tertiary rounded-lg p-3 mb-4 flex items-center justify-between">
          <div className="text-center">
            <div className="text-2xl font-bold text-text-primary font-mono">{count}</div>
            <div className="text-[11px] text-text-muted uppercase tracking-wide">folders</div>
          </div>
          <div className="w-px h-8 bg-border" />
          <div className="text-center">
            <div className={`text-2xl font-bold font-mono ${isPermanent ? 'text-red-400' : 'text-green-400'}`}>
              {totalSize}
            </div>
            <div className="text-[11px] text-text-muted uppercase tracking-wide">to be freed</div>
          </div>
        </div>

        {/* Mode toggle */}
        <div className="flex rounded-lg border border-border overflow-hidden mb-5 text-xs">
          <button
            onClick={() => setMode('trash')}
            className={`flex-1 py-2 flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'trash'
                ? 'bg-bg-hover text-text-primary font-medium'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Move to Trash
          </button>
          <div className="w-px bg-border" />
          <button
            onClick={() => setMode('permanent')}
            className={`flex-1 py-2 flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'permanent'
                ? 'bg-red-500/10 text-red-400 font-medium'
                : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path d="M18.364 5.636l-12.728 12.728M5.636 5.636l12.728 12.728" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Delete Permanently
          </button>
        </div>

        {isPermanent && (
          <div className="flex items-start gap-2 text-xs text-red-400/80 bg-red-500/5 border border-red-500/15 rounded-lg px-3 py-2 mb-4">
            <span className="mt-0.5 shrink-0">⚠</span>
            <span>Permanent deletion cannot be undone. Make sure your code is version-controlled.</span>
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-sm text-text-secondary border border-border hover:border-border-strong hover:text-text-primary transition-colors"
          >
            Cancel
          </button>
          <button
            ref={confirmBtnRef}
            onClick={() => onConfirm(isPermanent)}
            className={`px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors ${
              isPermanent ? 'bg-red-600 hover:bg-red-700' : 'bg-red-500 hover:bg-red-600'
            }`}
          >
            {isPermanent ? 'Delete Forever' : 'Move to Trash'}
          </button>
        </div>
      </div>
    </div>
  );
}
