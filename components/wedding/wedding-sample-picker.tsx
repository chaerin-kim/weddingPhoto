'use client';

import Image from 'next/image';
import { useId, useRef } from 'react';
import { WEDDING_PORTFOLIOS, WEDDING_SAMPLES } from '@/lib/wedding-samples';
import type { PortraitSubjectCount } from '@/types/wedding';
import { UploadCard } from './upload-card';

interface WeddingSamplePickerProps {
  mode: 'gallery' | 'upload';
  onModeChange: (mode: WeddingSamplePickerProps['mode']) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  uploadedImage: string | null;
  onUpload: (dataUrl: string | null) => void;
  subjectCount: PortraitSubjectCount;
  onSubjectCountChange: (count: PortraitSubjectCount) => void;
}

export function WeddingSamplePicker({
  mode, onModeChange, selectedId, onSelect, uploadedImage, onUpload, subjectCount, onSubjectCountChange,
}: WeddingSamplePickerProps) {
  const samples = WEDDING_SAMPLES.filter(({ people }) => people === subjectCount);
  const selected = samples.find(({ id }) => id === selectedId);
  const gallery = useRef<HTMLDivElement>(null);
  const galleryId = useId();

  function moveGallery(direction: -1 | 1) {
    const strip = gallery.current;
    if (!strip) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollBy({ left: direction * strip.clientWidth * 0.8, behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  return (
    <section className="space-y-3" aria-labelledby="wedding-sample-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="wedding-sample-heading" className="font-display text-lg font-semibold text-stone-900">웨딩 샘플</h3>
        <div role="group" aria-label="샘플 가져오기" className="flex gap-0.5 rounded-lg border border-stone-200 bg-stone-50 p-0.5">
          {([
            ['gallery', '추천 샘플'],
            ['upload', '직접 올리기'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => onModeChange(value)}
              className={`rounded-md px-3 py-2 text-xs font-medium focus-visible:outline-wine-700 ${
                mode === value ? 'bg-white text-wine-800 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label="촬영 인원" className="grid grid-cols-2 gap-2">
        {([[1, '1인 화보'], [2, '커플 화보']] as const).map(([count, label]) => (
          <button key={count} type="button" aria-pressed={subjectCount === count} onClick={() => onSubjectCountChange(count)} className={`rounded-lg border px-3 py-2.5 text-sm font-medium focus-visible:outline-wine-700 ${subjectCount === count ? 'border-wine-700 bg-wine-50 text-wine-800' : 'border-stone-200 text-stone-700 hover:bg-stone-50'}`}>
            {label}
          </button>
        ))}
      </div>

      {mode === 'gallery' ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-stone-700">AI 스타일 컷 {samples.length}장 중 한 장을 골라주세요.</p>
            <div className="flex shrink-0 gap-1.5">
              <button type="button" aria-controls={galleryId} aria-label="이전 샘플 보기" onClick={() => moveGallery(-1)} className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 text-stone-800 hover:border-wine-300 hover:bg-wine-50 focus-visible:outline-wine-700">←</button>
              <button type="button" aria-controls={galleryId} aria-label="다음 샘플 보기" onClick={() => moveGallery(1)} className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 text-stone-800 hover:border-wine-300 hover:bg-wine-50 focus-visible:outline-wine-700">→</button>
            </div>
          </div>
          <div key={subjectCount} ref={gallery} id={galleryId} role="radiogroup" aria-label="웨딩 샘플 한 장 선택" className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain p-1 pb-3 [scrollbar-width:thin]">
            {samples.map((sample) => {
              const active = sample.id === selectedId;
              return (
                <label
                  key={sample.id}
                  className={`relative w-[46%] min-w-[116px] shrink-0 snap-start cursor-pointer overflow-hidden rounded-xl border text-left focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-wine-700 sm:w-[30%] ${
                    active ? 'border-wine-700 bg-wine-50 ring-1 ring-wine-700' : 'border-stone-200 bg-white hover:border-wine-300'
                  }`}
                >
                  <input type="radio" name={`sample-${galleryId}`} value={sample.id} checked={active} onChange={() => onSelect(sample.id)} className="sr-only" />
                  <div className="relative aspect-[4/5] bg-stone-100">
                    <Image src={sample.imageUrl} alt="" fill sizes="(min-width: 640px) 180px, 45vw" className={subjectCount === 2 ? 'object-contain' : 'object-cover object-[50%_38%]'} />
                    {active && <span aria-hidden="true" className="absolute right-2 top-2 rounded-full bg-wine-700 px-2 py-1 text-xs font-semibold text-white shadow-sm">✓ 선택</span>}
                  </div>
                  <div className="space-y-0.5 px-3 py-2.5">
                    <span className="block text-sm font-semibold leading-snug text-stone-900">{sample.label}</span>
                    <span className="block text-xs leading-snug text-stone-600">{sample.description}</span>
                  </div>
                </label>
              );
            })}
          </div>
          {selected && (
            <details className="rounded-lg border border-wine-100 bg-wine-50/50 px-3 py-2.5 text-sm text-stone-700">
              <summary className="cursor-pointer"><strong className="font-semibold text-wine-800">{selected.label}</strong> 선택됨 · 크게 보기</summary>
              <div className="relative mt-2 h-72 overflow-hidden rounded-lg bg-stone-100 sm:h-96">
                <Image src={selected.imageUrl} alt={selected.label} fill sizes="(min-width: 640px) 600px, 95vw" className="object-contain" />
              </div>
            </details>
          )}
          <details className="border-t border-stone-200 pt-3 text-sm text-stone-600">
            <summary className="cursor-pointer font-medium text-stone-800">실제 웨딩 스튜디오 포트폴리오</summary>
            <p className="mt-2 text-xs leading-relaxed">스튜디오별 원본 화보를 새 탭에서 볼 수 있어요.</p>
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-3">
              {WEDDING_PORTFOLIOS.map(({ studio, url, description }) => (
                <li key={studio}>
                  <a href={url} target="_blank" rel="noreferrer" className="block rounded-lg border border-stone-200 px-3 py-2 hover:border-wine-300 focus-visible:outline-wine-700">
                    <span className="block font-medium text-wine-800">{studio} <span aria-hidden="true">↗</span></span>
                    <span className="text-xs">{description}</span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <UploadCard
          bare
          title=""
          description={subjectCount === 2 ? '두 사람의 얼굴과 왼쪽·오른쪽 위치가 분명한 예시 사진을 올려주세요.' : '한 사람이 나온 원하는 예시 사진을 올려주세요.'}
          imagePreview={uploadedImage}
          onImageChange={onUpload}
          onImageRemove={() => onUpload(null)}
        />
      )}
    </section>
  );
}
