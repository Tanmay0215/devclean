import { useState, useCallback, useRef, useEffect } from 'react';
import type { ScannedFolder, ScanProgress, CleanResult, CleanProgress } from '@shared/types';

export type AppState = 'idle' | 'scanning' | 'sizing' | 'ready' | 'cleaning' | 'done';

interface DevCleanState {
  appState: AppState;
  rootDir: string | null;
  folders: ScannedFolder[];
  selected: Set<string>;
  /** paths currently being trashed — used to drive row exit animations */
  deletingPaths: Set<string>;
  scanProgress: ScanProgress | null;
  cleanProgress: CleanProgress | null;
  lastCleanResult: CleanResult | null;
  error: string | null;
}

const INITIAL: DevCleanState = {
  appState: 'idle',
  rootDir: null,
  folders: [],
  selected: new Set(),
  deletingPaths: new Set(),
  scanProgress: null,
  cleanProgress: null,
  lastCleanResult: null,
  error: null,
};

export function useDevClean() {
  const [state, setState] = useState<DevCleanState>(INITIAL);
  const unsubRefs = useRef<Array<() => void>>([]);

  useEffect(() => {
    return () => { unsubRefs.current.forEach((fn) => fn()); };
  }, []);

  const startScan = useCallback(async (dir: string) => {
    unsubRefs.current.forEach((fn) => fn());
    unsubRefs.current = [];

    setState((s) => ({
      ...INITIAL,
      rootDir: dir,
      appState: 'scanning',
    }));

    unsubRefs.current.push(
      window.devClean.onScanProgress((p) =>
        setState((s) => ({ ...s, scanProgress: p })),
      ),
      window.devClean.onSizeUpdate((u) =>
        setState((s) => ({
          ...s,
          folders: s.folders.map((f) =>
            f.id === u.id ? { ...f, sizeBytes: u.sizeBytes, sizeHuman: u.sizeHuman } : f,
          ),
        })),
      ),
    );

    try {
      const folders = await window.devClean.startScan(dir);

      setState((s) => ({
        ...s,
        folders,
        appState: folders.length === 0 ? 'ready' : 'sizing',
        scanProgress: null,
      }));

      if (folders.length > 0) {
        await window.devClean.getSizes(folders.map((f) => ({ id: f.id, path: f.path })));
        setState((s) => ({ ...s, appState: 'ready' }));
      }
    } catch (err) {
      setState((s) => ({
        ...s,
        appState: 'idle',
        error: err instanceof Error ? err.message : 'Scan failed',
      }));
    }
  }, []);

  // Auto-pick a directory + scan
  const selectDirectory = useCallback(async () => {
    const dir = await window.devClean.selectDirectory();
    if (dir) startScan(dir);
  }, [startScan]);

  const toggleSelect = useCallback((id: string) => {
    setState((s) => {
      const next = new Set(s.selected);
      next.has(id) ? next.delete(id) : next.add(id);
      return { ...s, selected: next };
    });
  }, []);

  const selectAll = useCallback(() => {
    setState((s) => ({ ...s, selected: new Set(s.folders.map((f) => f.id)) }));
  }, []);

  const selectAllSafe = useCallback(() => {
    setState((s) => ({
      ...s,
      selected: new Set(s.folders.filter((f) => f.isSafe).map((f) => f.id)),
    }));
  }, []);

  const clearSelection = useCallback(() => {
    setState((s) => ({ ...s, selected: new Set() }));
  }, []);

  const cleanSelected = useCallback(async (permanent = false) => {
    const paths = state.folders
      .filter((f) => state.selected.has(f.id))
      .map((f) => f.path);

    const unsubClean = window.devClean.onCleanProgress((p: CleanProgress) => {
      setState((s) => ({
        ...s,
        cleanProgress: p,
        // Mark the path being cleaned so its row can animate out
        deletingPaths: p.currentPath
          ? new Set([...s.deletingPaths, p.currentPath])
          : s.deletingPaths,
      }));
    });
    unsubRefs.current.push(unsubClean);

    setState((s) => ({ ...s, appState: 'cleaning', cleanProgress: null, deletingPaths: new Set() }));

    const result = await window.devClean.cleanFolders(paths, permanent);

    // Small pause so exit animations finish before rows disappear
    await new Promise<void>((r) => setTimeout(r, 500));

    setState((s) => ({
      ...s,
      appState: 'done',
      folders: s.folders.filter((f) => !result.cleaned.includes(f.path)),
      selected: new Set(),
      deletingPaths: new Set(),
      cleanProgress: null,
      lastCleanResult: result,
    }));
  }, [state.folders, state.selected]);

  const reset = useCallback(() => {
    window.devClean.cancelScan();
    setState(INITIAL);
  }, []);

  const totalSelectedBytes = state.folders
    .filter((f) => state.selected.has(f.id) && f.sizeBytes > 0)
    .reduce((sum, f) => sum + f.sizeBytes, 0);

  const totalFoundBytes = state.folders
    .filter((f) => f.sizeBytes > 0)
    .reduce((sum, f) => sum + f.sizeBytes, 0);

  return {
    ...state,
    totalSelectedBytes,
    totalFoundBytes,
    selectDirectory,
    startScan,
    toggleSelect,
    selectAll,
    selectAllSafe,
    clearSelection,
    cleanSelected,
    reset,
  };
}
