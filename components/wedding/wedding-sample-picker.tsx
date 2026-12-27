'use client';

import Image from 'next/image';
import { useId, useRef } from 'react';
import { WEDDING_SAMPLES } from '@/lib/wedding-samples';
import type { PortraitSubjectCount } from '@/types/wedding';
import { UploadCard } from './upload-card';
import { StudioReferencePanel } from './studio-reference-panel';
import { StudioMoodPicker } from './studio-mood-picker';

export type WeddingSampleMode = 'mood' | 'gallery' | 'upload';
interface WeddingSamplePickerProps {
  mode: WeddingSampleMode;
  onModeChange: (mode: WeddingSamplePickerProps['mode']) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  uploadedImage: string | null;
  onUpload: (dataUrl: string | null) => void;
  subjectCount: PortraitSubjectCount;
  onSubjectCountChange: (count: PortraitSubjectCount) => void;
  moodId: string | null;
  onMoodChange: (id: string) => void;
}

export function WeddingSamplePicker({
  mode, onModeChange, selectedId, onSelect, uploadedImage, onUpload, subjectCount, onSubjectCountChange, moodId, onMoodChange,
}: WeddingSamplePickerProps) {
  const samples = WEDDING_SAMPLES.filter(({ people }) => people === subjectCount);
  const selected = samples.find(({ id }) => id === selectedId);
  const gallery = useRef<HTMLDivElement>(null);
  const galleryId = useId();
  const sourceOptions: [WeddingSampleMode, string][] = subjectCount === 2
    ? [['mood', '스튜디오 무드'], ['gallery', 'AI 예시'], ['upload', '직접 올리기']]
    : [['gallery', '추천 샘플'], ['upload', '직접 올리기']];

  function moveGallery(direction: -1 | 1) {
    const strip = gallery.current;
    if (!strip) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollBy({ left: direction * strip.clientWidth * 0.8, behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  return (
    <section className="space-y-3" aria-labelledby="wedding-sample-heading">
      <div role="group" aria-label="촬영 인원" className="grid grid-cols-2 gap-2">
        {([[1, '1인 화보'], [2, '커플 화보']] as const).map(([count, label]) => (
          <button key={count} type="button" aria-pressed={subjectCount === count} onClick={() => onSubjectCountChange(count)} className={`rounded-lg border px-3 py-2.5 text-sm font-medium focus-visible:outline-archive-rose-ink ${subjectCount === count ? 'border-archive-ink bg-archive-ink text-white' : 'border-archive-line text-stone-700 hover:bg-archive-frost'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <h3 id="wedding-sample-heading" className="font-display text-xl font-semibold text-archive-ink">{mode === 'mood' ? '촬영 무드' : '웨딩 샘플'}</h3>
        <div role="group" aria-label="샘플 가져오기" className="flex flex-wrap gap-0.5 rounded-lg border border-archive-line bg-archive-frost p-0.5">
          {sourceOptions.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => onModeChange(value)}
              className={`rounded-md px-2.5 py-2 text-xs font-medium focus-visible:outline-archive-rose-ink ${
                mode === value ? 'bg-white text-archive-ink shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === 'mood' ? (
        <>
          <StudioMoodPicker value={moodId} onChange={onMoodChange} />
          <StudioReferencePanel couple />
        </>
      ) : mode === 'gallery' ? (
        <>
          {subjectCount === 2 && <StudioReferencePanel couple />}
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-stone-700">AI 스타일 컷 {samples.length}장 중 한 장을 골라주세요.</p>
            <div className="flex shrink-0 gap-1.5">
              <button type="button" aria-controls={galleryId} aria-label="이전 샘플 보기" onClick={() => moveGallery(-1)} className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 text-stone-800 hover:border-archive-sky hover:bg-archive-frost focus-visible:outline-archive-rose-ink">←</button>
              <button type="button" aria-controls={galleryId} aria-label="다음 샘플 보기" onClick={() => moveGallery(1)} className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 text-stone-800 hover:border-archive-sky hover:bg-archive-frost focus-visible:outline-archive-rose-ink">→</button>
            </div>
          </div>
          <div key={subjectCount} ref={gallery} id={galleryId} role="radiogroup" aria-label="웨딩 샘플 한 장 선택" className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain p-1 pb-3 [scrollbar-width:thin]">
            {samples.map((sample) => {
              const active = sample.id === selectedId;
              return (
                <label
                  key={sample.id}
                  className={`relative w-[46%] min-w-[116px] shrink-0 snap-start cursor-pointer overflow-hidden rounded-xl border text-left focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-archive-rose-ink sm:w-[30%] ${
                    active ? 'border-archive-ink bg-archive-frost ring-1 ring-archive-ink' : 'border-stone-200 bg-white hover:border-archive-sky'
                  }`}
                >
                  <input type="radio" name={`sample-${galleryId}`} value={sample.id} checked={active} onChange={() => onSelect(sample.id)} className="sr-only" />
                  <div className="relative aspect-[4/5] bg-stone-100">
                    <Image src={sample.imageUrl} alt="" fill sizes="(min-width: 640px) 180px, 45vw" className={subjectCount === 2 ? 'object-contain' : 'object-cover object-[50%_38%]'} />
                    {active && <span aria-hidden="true" className="absolute right-2 top-2 rounded-full bg-archive-ink px-2 py-1 text-xs font-semibold text-white shadow-sm">✓ 선택</span>}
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
            <details className="rounded-lg border border-archive-sky bg-archive-frost/50 px-3 py-2.5 text-sm text-stone-700">
              <summary className="cursor-pointer"><strong className="font-semibold text-archive-ink">{selected.label}</strong> 선택됨 · 크게 보기</summary>
              <div className="relative mt-2 h-72 overflow-hidden rounded-lg bg-stone-100 sm:h-96">
                <Image src={selected.imageUrl} alt={selected.label} fill sizes="(min-width: 640px) 600px, 95vw" className="object-contain" />
              </div>
            </details>
          )}
          {subjectCount === 1 && <StudioReferencePanel couple={false} />}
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
