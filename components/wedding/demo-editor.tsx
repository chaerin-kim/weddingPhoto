'use client';

import { useState } from 'react';
import { createDemoDressSelection, DEMO_PHOTO, DEMO_TONES, renderDemoPhoto } from '@/lib/demo';
import type { AnnotationPin } from '@/types/wedding';
import { useEditHistory } from '@/lib/use-edit-history';
import { GenerateButton } from './generate-button';
import { PinAnnotator } from './pin-annotator';
import { ResultPanel } from './result-panel';

export function DemoEditor() {
  const [source, setSource] = useState(DEMO_PHOTO);
  const [pins, setPins] = useState<AnnotationPin[]>([]);
  const [tone, setTone] = useState<(typeof DEMO_TONES)[number]>(DEMO_TONES[0]);
  const history = useEditHistory();
  const [editNumber, setEditNumber] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const masks = pins.flatMap(({ maskDataUrl }) => maskDataUrl ? [maskDataUrl] : []);

  async function handlePreview() {
    if (!masks.length) return;
    setIsGenerating(true);
    setError(null);
    try {
      const base64 = await renderDemoPhoto(source, masks, tone);
      history.record({ source, base64, mimeType: 'image/png' });
      requestAnimationFrame(() => document.getElementById('demo-result')?.scrollIntoView({ block: 'start' }));
    } catch {
      setError('미리보기를 만들지 못했어요. 다시 시도해주세요.');
    } finally {
      setIsGenerating(false);
    }
  }

  function resetSelection(next: AnnotationPin[]) {
    setPins(next);
    setEditNumber((current) => current + 1);
    setError(null);
  }

  function continueEdit() {
    const result = history.selected;
    if (!result) return;
    setSource(`data:${result.mimeType};base64,${result.base64}`);
    resetSelection([]);
    document.getElementById('demo-editor')?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="space-y-5">
      <section id="demo-editor" className="scroll-mt-6 overflow-hidden rounded-2xl border border-wine-200/70 bg-white shadow-card">
        <div className="border-b border-wine-100 bg-gradient-to-br from-wine-50 to-white px-5 py-6 sm:px-8">
          <h2 className="font-display text-2xl font-semibold text-stone-900">드레스 색조 연습</h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            브라우저에서 드레스의 선택 영역만 색을 바꾸는 체험이에요. 얼굴과 구도를 반영한 화보는 화보 스튜디오에서 만들 수 있어요.
          </p>
        </div>
        <fieldset disabled={isGenerating} className="min-w-0 space-y-6 p-5 sm:p-8">
          <legend className="sr-only">샘플 화보 편집 도구</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => resetSelection([createDemoDressSelection()])} className="rounded-lg bg-wine-50 px-3 py-2.5 text-sm font-semibold text-wine-800 ring-1 ring-inset ring-wine-200 hover:bg-wine-100 focus-visible:outline-wine-700">드레스 윤곽 선택</button>
            <button type="button" disabled={masks.length === 0} onClick={() => resetSelection([])} className="rounded-lg border border-stone-200 px-3 py-2.5 text-sm text-stone-700 hover:bg-stone-50 focus-visible:outline-wine-700 disabled:opacity-45">선택 지우기</button>
          </div>
          <PinAnnotator
            key={editNumber}
            demo
            baseImage={source}
            onBaseImageChange={() => {}}
            onBaseImageRemove={() => {}}
            pins={pins}
            onPinsChange={setPins}
          />
          <div className="space-y-2">
            <p className="text-sm font-semibold text-stone-800" id="demo-tone-label">색조</p>
            <div aria-labelledby="demo-tone-label" role="group" className="grid grid-cols-3 gap-2">
              {DEMO_TONES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={tone.id === option.id}
                  onClick={() => setTone(option)}
                  className={`flex flex-wrap items-center justify-center gap-1.5 rounded-lg border px-2 py-3 text-sm focus-visible:outline-wine-700 ${
                    tone.id === option.id ? 'border-wine-700 bg-wine-50 font-semibold text-wine-800' : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ backgroundColor: option.color }} />
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <GenerateButton
            onClick={handlePreview}
            disabled={masks.length === 0}
            isLoading={isGenerating}
            label="선택 영역 색조 미리보기"
            loadingLabel="미리보기를 만드는 중…"
          />
          {masks.length === 0 && <p className="text-center text-sm text-stone-600">드레스 윤곽을 선택하거나 브러시로 원하는 곳을 직접 칠해보세요.</p>}
        </fieldset>
      </section>
      <div id="demo-result" className="scroll-mt-6">
        <ResultPanel demo history={history} error={error} isGenerating={isGenerating} onContinueEdit={continueEdit} />
      </div>
    </div>
  );
}
