'use client';

import Image from 'next/image';
import { WEDDING_SAMPLES } from '@/lib/wedding-samples';
import { UploadCard } from './upload-card';

interface WeddingSamplePickerProps {
  mode: 'gallery' | 'upload';
  onModeChange: (mode: WeddingSamplePickerProps['mode']) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  uploadedImage: string | null;
  onUpload: (dataUrl: string | null) => void;
}

export function WeddingSamplePicker({
  mode, onModeChange, selectedId, onSelect, uploadedImage, onUpload,
}: WeddingSamplePickerProps) {
  const selected = WEDDING_SAMPLES.find(({ id }) => id === selectedId);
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

      {mode === 'gallery' ? (
        <>
          <p className="text-sm text-stone-600">따라 하고 싶은 구도와 조명의 샘플을 골라주세요.</p>
          <div role="group" aria-label="추천 웨딩 사진" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {WEDDING_SAMPLES.map((sample) => {
              const active = sample.id === selectedId;
              return (
                <button
                  key={sample.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelect(sample.id)}
                  className={`group min-w-0 overflow-hidden rounded-xl border text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine-700 ${
                    active ? 'border-wine-700 bg-wine-50 ring-1 ring-wine-700' : 'border-stone-200 bg-white hover:border-wine-400'
                  }`}
                >
                  <div className="relative h-32 bg-stone-100 sm:h-36">
                    <Image src={sample.imageUrl} alt="" fill sizes="(min-width: 640px) 144px, 45vw" className="object-contain" />
                    {active && <span aria-hidden="true" className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-wine-700 text-xs font-bold text-white">✓</span>}
                  </div>
                  <div className="space-y-0.5 px-2.5 py-2">
                    <span className="block text-sm font-semibold leading-snug text-stone-900">{sample.label}</span>
                    <span className="block text-xs leading-snug text-stone-600">{sample.description}</span>
                  </div>
                </button>
              );
            })}
          </div>
          {selected && (
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 text-xs text-stone-600">
              <a href={selected.sourceUrl} target="_blank" rel="noreferrer" className="break-words font-medium text-wine-800 underline underline-offset-2">
                {selected.photographer} / Pexels ↗
              </a>
              <details key={selected.id} className="min-w-0 open:w-full">
                <summary className="cursor-pointer font-medium text-stone-700">선택한 사진 크게 보기</summary>
                <div className="relative mt-2 h-64 overflow-hidden rounded-lg bg-stone-100 sm:h-80">
                  <Image src={selected.imageUrl} alt={selected.label} fill sizes="(min-width: 640px) 600px, 95vw" className="object-contain" />
                </div>
              </details>
            </div>
          )}
        </>
      ) : (
        <UploadCard
          bare
          title=""
          description="한 사람이 나온 원하는 예시 사진을 올려주세요."
          imagePreview={uploadedImage}
          onImageChange={onUpload}
          onImageRemove={() => onUpload(null)}
        />
      )}
    </section>
  );
}
