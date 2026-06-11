import fs from 'fs/promises';
import path from 'path';
import type { FolderType, ScannedFolder } from '../../shared/types';
import { nanoid } from '../utils/nanoid';

/** Map from folder name to (type, safeByDefault) */
const FOLDER_RULES: Record<string, { type: FolderType; safe: boolean }> = {
  node_modules:    { type: 'node_modules',  safe: true  },
  '.next':         { type: 'next_build',    safe: true  },
  '.nuxt':         { type: 'nuxt_build',    safe: true  },
  '.cache':        { type: 'cache',         safe: true  },
  '.turbo':        { type: 'turbo_cache',   safe: true  },
  '.parcel-cache': { type: 'parcel_cache',  safe: true  },
  '.svelte-kit':   { type: 'sveltekit',     safe: true  },
  '.vercel':       { type: 'vercel_output', safe: true  },
  '.output':       { type: 'nuxt_build',    safe: true  },
  dist:            { type: 'dist',          safe: false },
  build:           { type: 'build',         safe: false },
  __pycache__:     { type: 'pycache',       safe: true  },
  '.pytest_cache': { type: 'pytest_cache',  safe: true  },
  DerivedData:     { type: 'derived_data',  safe: true  },
  '.gradle':       { type: 'gradle',        safe: true  },
  target:          { type: 'cargo_target',  safe: false },
};

export const SCANNABLE_NAMES = new Set(Object.keys(FOLDER_RULES));

async function exists(p: string): Promise<boolean> {
  try { await fs.access(p); return true; } catch { return false; }
}

async function readJsonFile(p: string): Promise<Record<string, unknown> | null> {
  try {
    const txt = await fs.readFile(p, 'utf-8');
    return JSON.parse(txt) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Returns the project name from a package.json or Cargo.toml */
async function resolveProjectName(dir: string): Promise<string> {
  const pkg = await readJsonFile(path.join(dir, 'package.json'));
  if (pkg?.name && typeof pkg.name === 'string') return pkg.name;
  const cargoPath = path.join(dir, 'Cargo.toml');
  if (await exists(cargoPath)) {
    try {
      const txt = await fs.readFile(cargoPath, 'utf-8');
      const match = txt.match(/^name\s*=\s*"([^"]+)"/m);
      if (match) return match[1];
    } catch { /* ignore */ }
  }
  return path.basename(dir);
}

/** Verify that a dist/ folder is a build artifact, not manually crafted. */
async function isDistArtifact(parentDir: string): Promise<boolean> {
  const pkg = await readJsonFile(path.join(parentDir, 'package.json'));
  if (!pkg) return false;
  const scripts = pkg.scripts as Record<string, string> | undefined;
  if (!scripts) return false;
  return Object.values(scripts).some(
    (s) => typeof s === 'string' && /\b(tsc|vite build|webpack|rollup|esbuild|next build|nuxt build)\b/.test(s),
  );
}

/** Verify build/ is a compiler output, not a source directory. */
async function isBuildArtifact(parentDir: string): Promise<boolean> {
  // CMake / Makefile projects
  if (
    (await exists(path.join(parentDir, 'CMakeLists.txt'))) ||
    (await exists(path.join(parentDir, 'Makefile')))
  ) return true;
  // JS project with a build script
  return isDistArtifact(parentDir);
}

/** Verify target/ is Rust/Java and not a source directory. */
async function isCargoOrMavenTarget(parentDir: string): Promise<boolean> {
  return (
    (await exists(path.join(parentDir, 'Cargo.toml'))) ||
    (await exists(path.join(parentDir, 'pom.xml'))) ||
    (await exists(path.join(parentDir, 'build.gradle')))
  );
}

export async function classifyFolder(
  folderPath: string,
  folderName: string,
): Promise<ScannedFolder | null> {
  const rule = FOLDER_RULES[folderName];
  if (!rule) return null;

  const parentDir = path.dirname(folderPath);
  let safe = rule.safe;

  // --- Contextual verification ---
  switch (folderName) {
    case 'node_modules':
      if (!(await exists(path.join(parentDir, 'package.json')))) return null;
      break;

    case '.next':
      if (
        !(await exists(path.join(parentDir, 'next.config.js'))) &&
        !(await exists(path.join(parentDir, 'next.config.ts'))) &&
        !(await exists(path.join(parentDir, 'next.config.mjs')))
      ) {
        // Fall back: check package.json for next dependency
        const pkg = await readJsonFile(path.join(parentDir, 'package.json'));
        const deps = { ...(pkg?.dependencies as object), ...(pkg?.devDependencies as object) };
        if (!('next' in deps)) return null;
      }
      break;

    case '.nuxt':
    case '.output': {
      const pkg = await readJsonFile(path.join(parentDir, 'package.json'));
      const deps = { ...(pkg?.dependencies as object), ...(pkg?.devDependencies as object) };
      if (!('nuxt' in deps)) return null;
      break;
    }

    case '.svelte-kit': {
      const pkg = await readJsonFile(path.join(parentDir, 'package.json'));
      const deps = { ...(pkg?.dependencies as object), ...(pkg?.devDependencies as object) };
      if (!('@sveltejs/kit' in deps)) return null;
      break;
    }

    case 'dist':
      if (!(await isDistArtifact(parentDir))) return null;
      safe = true;
      break;

    case 'build':
      if (!(await isBuildArtifact(parentDir))) return null;
      safe = true;
      break;

    case 'target':
      if (!(await isCargoOrMavenTarget(parentDir))) return null;
      safe = true;
      break;

    case 'DerivedData': {
      // Must be under ~/Library/Developer/Xcode/DerivedData OR a Xcode project nearby
      const home = process.env.HOME ?? '';
      const xcodeDerived = path.join(home, 'Library', 'Developer', 'Xcode', 'DerivedData');
      if (!folderPath.startsWith(xcodeDerived) && !(await exists(path.join(parentDir, '*.xcodeproj')))) {
        // Check for any .xcodeproj in parent
        try {
          const siblings = await fs.readdir(parentDir);
          if (!siblings.some((s) => s.endsWith('.xcodeproj') || s.endsWith('.xcworkspace'))) {
            return null;
          }
        } catch { return null; }
      }
      break;
    }
  }

  const projectName = await resolveProjectName(parentDir);

  return {
    id: nanoid(),
    path: folderPath,
    name: folderName,
    type: rule.type,
    sizeBytes: -1,
    sizeHuman: '…',
    projectRoot: parentDir,
    projectName,
    isSafe: safe,
  };
}
