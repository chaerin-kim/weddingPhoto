'use client';

import { useState, type PointerEvent } from 'react';

interface PhotoComparisonProps {
  before: string;
  after: string;
  sourceLabel?: string;
}

export function PhotoComparison({ before, after, sourceLabel }: PhotoComparisonProps) {
  const [position, setPosition] = useState(50);
  const beforeLabel = sourceLabel || '편집 전';
  const afterLabel = sourceLabel ? '생성 결과' : '편집 후';

  function moveDivider(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setPosition(Math.max(0, Math.min(100, Math.round((event.clientX - left) / width * 100))));
  }

  return (
    <figure className="space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold text-stone-600">
        <span>{beforeLabel}</span>
        <span>{afterLabel}</span>
      </div>
      <div className="flex justify-center overflow-hidden rounded-xl bg-stone-100">
        <div
          className="relative max-w-full touch-pan-y cursor-ew-resize select-none overflow-hidden"
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            moveDivider(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) moveDivider(event);
          }}
        >
          {/* These images have dimensions supplied at runtime by the uploads and model. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={after} alt={`${afterLabel} 사진`} draggable={false} className="block max-h-[min(65svh,36rem)] max-w-full object-contain" />
          <div className="pointer-events-none absolute inset-0 overflow-hidden bg-stone-100" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={before} alt={`${beforeLabel} 사진`} draggable={false} className="h-full w-full object-contain" />
          </div>
          {position > 0 && position < 100 && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_5px_#0006]" style={{ left: `${position}%` }}>
              <span className="absolute left-1/2 top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-stone-200 bg-white text-wine-800 shadow-md">↔</span>
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setPosition(100)} className="shrink-0 rounded-md px-2 py-2 text-xs font-medium text-wine-800 hover:bg-wine-50 focus-visible:outline-wine-700">{sourceLabel ? '샘플만' : '편집 전만'}</button>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(event) => setPosition(event.currentTarget.valueAsNumber)}
          aria-label={sourceLabel ? '샘플과 생성 결과 비교' : '편집 전후 비교'}
          aria-valuetext={`${beforeLabel} ${position}%, ${afterLabel} ${100 - position}%`}
          className="h-7 min-w-0 flex-1 cursor-ew-resize accent-wine-700 focus-visible:outline-wine-700"
        />
        <button type="button" onClick={() => setPosition(0)} className="shrink-0 rounded-md px-2 py-2 text-xs font-medium text-wine-800 hover:bg-wine-50 focus-visible:outline-wine-700">{sourceLabel ? '결과만' : '편집 후만'}</button>
      </div>
    </figure>
  );
}
