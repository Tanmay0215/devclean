export type FolderType =
  | 'node_modules'
  | 'next_build'
  | 'nuxt_build'
  | 'cache'
  | 'turbo_cache'
  | 'parcel_cache'
  | 'sveltekit'
  | 'dist'
  | 'build'
  | 'pycache'
  | 'pytest_cache'
  | 'derived_data'
  | 'gradle'
  | 'cargo_target'
  | 'vercel_output';

export interface ScannedFolder {
  id: string;
  path: string;
  name: string;
  type: FolderType;
  /** bytes; -1 = not yet calculated */
  sizeBytes: number;
  sizeHuman: string;
  /** nearest ancestor with a manifest file */
  projectRoot: string;
  projectName: string;
  /** false for dist/build folders that need closer inspection */
  isSafe: boolean;
}

export interface ScanProgress {
  found: number;
  currentPath: string;
}

export interface SizeUpdate {
  id: string;
  sizeBytes: number;
  sizeHuman: string;
}

export interface CleanProgress {
  done: number;
  total: number;
  currentPath: string;
}

export interface CleanResult {
  cleaned: string[];
  failed: Array<{ path: string; error: string }>;
  freedBytes: number;
  freedHuman: string;
}

/** API surface exposed to renderer via contextBridge */
export interface DevCleanBridge {
  selectDirectory(): Promise<string | null>;
  getHomeDir(): Promise<string>;
  startScan(dir: string): Promise<ScannedFolder[]>;
  getSizes(items: Array<{ id: string; path: string }>): Promise<void>;
  cleanFolders(paths: string[], permanent?: boolean): Promise<CleanResult>;
  cancelScan(): void;
  revealInFinder(path: string): Promise<void>;

  onScanProgress(cb: (p: ScanProgress) => void): () => void;
  onSizeUpdate(cb: (u: SizeUpdate) => void): () => void;
  onCleanProgress(cb: (p: CleanProgress) => void): () => void;
}

declare global {
  interface Window {
    devClean: DevCleanBridge;
  }
}
