'use client';

import { useState } from 'react';
import { loadImage } from '@/lib/composite';
import { closestPortraitRatio, MAKEUP_STYLES, RETOUCH_LEVELS } from '@/lib/portrait';
import type { PhotoResult } from '@/lib/use-edit-history';
import type { GeneratePortraitRequest, GenerateWeddingResponse, MakeupStyle, RetouchLevel } from '@/types/wedding';
import { GenerateButton } from './generate-button';
import { UploadCard } from './upload-card';

interface PortraitStudioProps {
  isGenerating: boolean;
  onGeneratingChange: (generating: boolean) => void;
  onError: (message: string | null) => void;
  onResult: (result: PhotoResult) => void;
}

function choiceClass(selected: boolean) {
  return `rounded-lg border px-2.5 py-2.5 text-sm focus-visible:outline-wine-700 ${
    selected ? 'border-wine-700 bg-wine-50 font-semibold text-wine-800' : 'border-stone-200 text-stone-700 hover:bg-stone-50'
  }`;
}

export function PortraitStudio({ isGenerating, onGeneratingChange, onError, onResult }: PortraitStudioProps) {
  const [mode, setMode] = useState<'studio' | 'retouch'>('studio');
  const [sample, setSample] = useState<string | null>(null);
  const [face, setFace] = useState<string | null>(null);
  const [alternate, setAlternate] = useState<string | null>(null);
  const [makeup, setMakeup] = useState<MakeupStyle>('natural');
  const [retouch, setRetouch] = useState<RetouchLevel>('light');
  const isStudio = mode === 'studio';
  const source = isStudio ? sample : face;
  const canGenerate = Boolean(face && source && (isStudio || makeup !== 'none' || retouch !== 'none'));

  async function generate() {
    if (!canGenerate || !face || !source || isGenerating) return;
    onError(null);
    onGeneratingChange(true);

    try {
      const image = await loadImage(source);
      const shared = {
        faceImageBase64: face,
        makeup,
        retouch,
        aspectRatio: closestPortraitRatio(image.naturalWidth, image.naturalHeight),
      };
      const request: GeneratePortraitRequest = isStudio
        ? { ...shared, mode, sampleImageBase64: source, alternateFaceImageBase64: alternate ?? undefined }
        : { ...shared, mode };
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      const data: GenerateWeddingResponse = await response.json();
      if (!response.ok || !data.success || !data.imageBase64) {
        onError(data.error || '사진을 만들지 못했어요. 다시 시도해주세요.');
        return;
      }

      onResult({
        source,
        sourceLabel: isStudio ? '웨딩 샘플' : undefined,
        identityReference: isStudio ? face : undefined,
        base64: data.imageBase64,
        mimeType: data.imageMimeType || 'image/png',
      });
    } catch {
      onError('사진을 처리하지 못했어요. 파일을 확인하고 다시 시도해주세요.');
    } finally {
      onGeneratingChange(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-wine-200/70 bg-white shadow-card">
      <div className="border-b border-wine-100 bg-gradient-to-br from-wine-50 to-white px-5 py-6 sm:px-8">
        <h2 className="font-display text-2xl font-semibold text-stone-900">웨딩 화보 스튜디오</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">원하는 샘플의 구도로 화보를 만들거나, 내 사진에 메이크업과 피부 보정을 적용해보세요.</p>
      </div>

      <fieldset disabled={isGenerating} className="min-w-0 space-y-6 p-5 sm:p-8">
        <legend className="sr-only">웨딩 화보 제작 옵션</legend>
        <div role="group" aria-label="작업 방식" className="grid grid-cols-2 gap-2">
          <button type="button" className={choiceClass(isStudio)} aria-pressed={isStudio} onClick={() => setMode('studio')}>샘플처럼 만들기</button>
          <button type="button" className={choiceClass(!isStudio)} aria-pressed={!isStudio} onClick={() => setMode('retouch')}>내 사진 보정만</button>
        </div>

        <div className={isStudio ? 'grid gap-5 sm:grid-cols-2' : ''}>
          {isStudio && <UploadCard bare title="웨딩 샘플" description="한 사람이 나온 사진을 올려주세요. 구도, 드레스, 조명을 따라가요." imagePreview={sample} onImageChange={setSample} onImageRemove={() => setSample(null)} />}
          <UploadCard bare title="본인 사진" description="필터가 약하고 이목구비가 선명한 사진을 추천해요." imagePreview={face} onImageChange={setFace} onImageRemove={() => setFace(null)} />
        </div>

        {isStudio && (
          <details className="rounded-xl border border-stone-200 px-4 py-3">
            <summary className="cursor-pointer text-sm font-medium text-stone-700">다른 각도 사진 추가 {alternate ? '· 등록됨' : '(선택)'}</summary>
            <div className="pt-3">
              <UploadCard bare title="" description="샘플이 옆모습이라면 같은 사람의 옆모습 사진을 추가해보세요." imagePreview={alternate} onImageChange={setAlternate} onImageRemove={() => setAlternate(null)} />
            </div>
          </details>
        )}

        <div className="space-y-2 border-t border-stone-200 pt-5">
          <h3 id="makeup-heading" className="text-sm font-semibold text-stone-800">메이크업</h3>
          <div role="group" aria-labelledby="makeup-heading" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(MAKEUP_STYLES) as MakeupStyle[]).map((style) => (
              <button key={style} type="button" aria-pressed={makeup === style} onClick={() => setMakeup(style)} className={choiceClass(makeup === style)}>{MAKEUP_STYLES[style].label}</button>
            ))}
          </div>
          <p className="text-xs text-stone-600">{MAKEUP_STYLES[makeup].description}</p>
        </div>

        <div className="space-y-2">
          <h3 id="retouch-heading" className="text-sm font-semibold text-stone-800">피부 보정</h3>
          <div role="group" aria-labelledby="retouch-heading" className="grid grid-cols-3 gap-2">
            {(Object.keys(RETOUCH_LEVELS) as RetouchLevel[]).map((level) => (
              <button key={level} type="button" aria-pressed={retouch === level} onClick={() => setRetouch(level)} className={choiceClass(retouch === level)}>{RETOUCH_LEVELS[level].label}</button>
            ))}
          </div>
          <p className="text-xs text-stone-600">얼굴형과 이목구비는 유지하도록 요청하고, 피부 톤과 질감을 다듬어요.</p>
        </div>

        <GenerateButton onClick={generate} isLoading={isGenerating} disabled={!canGenerate} label={isStudio ? '샘플 구도로 화보 만들기' : '메이크업·보정 적용하기'} loadingLabel="사진을 만드는 중…" />
        {!canGenerate && <p className="text-center text-sm text-stone-600">{!face || !source
          ? isStudio ? '웨딩 샘플과 본인 사진을 올려주세요.' : '본인 사진을 올려주세요.'
          : '메이크업이나 피부 보정을 하나 이상 선택해주세요.'}</p>}
      </fieldset>
    </section>
  );
}
