import React from 'react';
import type { FolderType } from '@shared/types';

const BADGE_CONFIG: Record<FolderType, { label: string; color: string }> = {
  node_modules:  { label: 'node_modules', color: '#f97316' },
  next_build:    { label: '.next',        color: '#a8a8a8' },
  nuxt_build:    { label: '.nuxt',        color: '#00dc82' },
  cache:         { label: 'cache',        color: '#eab308' },
  turbo_cache:   { label: '.turbo',       color: '#ef4444' },
  parcel_cache:  { label: '.parcel',      color: '#f59e0b' },
  sveltekit:     { label: '.svelte-kit',  color: '#ff3e00' },
  dist:          { label: 'dist',         color: '#6366f1' },
  build:         { label: 'build',        color: '#8b5cf6' },
  pycache:       { label: '__pycache__',  color: '#3b82f6' },
  pytest_cache:  { label: '.pytest',      color: '#60a5fa' },
  derived_data:  { label: 'DerivedData',  color: '#14b8a6' },
  gradle:        { label: '.gradle',      color: '#02303a' },
  cargo_target:  { label: 'target',       color: '#ce422b' },
  vercel_output: { label: '.vercel',      color: '#ffffff' },
};

interface Props {
  type: FolderType;
}

export function TypeBadge({ type }: Props) {
  const { label, color } = BADGE_CONFIG[type] ?? { label: type, color: '#666' };
  return (
    <span
      className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium shrink-0"
      style={{
        color,
        background: `${color}18`,
        border: `1px solid ${color}30`,
      }}
    >
      {label}
    </span>
  );
}
