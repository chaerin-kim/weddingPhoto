'use client';

import { useState } from 'react';

export interface PhotoResult {
  source: string | null;
  sourceLabel?: string;
  moodLabel?: string;
  identityReference?: string;
  partnerIdentityReference?: string;
  base64: string;
  mimeType: string;
}

const HISTORY_LIMIT = 8;

export function useEditHistory() {
  const [history, setHistory] = useState<{
    versions: (PhotoResult & { id: number })[];
    selectedId: number | null;
  }>({ versions: [], selectedId: null });
  const selectedIndex = history.versions.findIndex(({ id }) => id === history.selectedId);

  function record(result: PhotoResult) {
    setHistory(({ versions }) => {
      const id = (versions.at(-1)?.id ?? 0) + 1;
      return {
        versions: [...versions.slice(-(HISTORY_LIMIT - 1)), { ...result, id }],
        selectedId: id,
      };
    });
  }

  function select(id: number) {
    setHistory((current) => current.versions.some((version) => version.id === id)
      ? { ...current, selectedId: id }
      : current);
  }

  return {
    versions: history.versions,
    selected: history.versions[selectedIndex],
    previous: history.versions[selectedIndex - 1],
    next: history.versions[selectedIndex + 1],
    record,
    select,
  };
}

export type EditHistory = ReturnType<typeof useEditHistory>;
