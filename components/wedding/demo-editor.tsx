'use client';

import { useState } from 'react';
import { DEMO_PHOTO, DEMO_TONES, renderDemoPhoto } from '@/lib/demo';
import type { AnnotationPin } from '@/types/wedding';
import { useEditHistory } from '@/lib/use-edit-history';
import { GenerateButton } from './generate-button';
import { PinAnnotator } from './pin-annotator';
import { ResultPanel } from './result-panel';

export function DemoEditor() {
  const [source, setSource] = useState(DEMO_PHOTO);
  const [pins, setPins] = useState<AnnotationPin[]>([
    { id: 'sample', xPercent: 50, yPercent: 59, comment: '드레스에 색조 더하기' },
  ]);
  const [tone, setTone] = useState<(typeof DEMO_TONES)[number]>(DEMO_TONES[0]);
  const history = useEditHistory();
  const [editNumber, setEditNumber] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePreview() {
    setIsGenerating(true);
    setError(null);
    try {
      const base64 = await renderDemoPhoto(source, pins, tone);
      history.record({ source, base64, mimeType: 'image/png' });
      requestAnimationFrame(() => document.getElementById('demo-result')?.scrollIntoView({ block: 'start' }));
    } catch {
      setError('미리보기를 만들지 못했어요. 다시 시도해주세요.');
    } finally {
      setIsGenerating(false);
    }
  }

  function continueEdit() {
    const result = history.selected;
    if (!result) return;
    setSource(`data:${result.mimeType};base64,${result.base64}`);
    setEditNumber((current) => current + 1);
    setPins([]);
    setError(null);
    document.getElementById('demo-editor')?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="space-y-5">
      <section id="demo-editor" className="scroll-mt-6 overflow-hidden rounded-2xl border border-wine-200/70 bg-white shadow-card">
        <div className="border-b border-wine-100 bg-gradient-to-br from-wine-50 to-white px-5 py-6 sm:px-8">
          <h2 id="demo-heading" tabIndex={-1} className="font-display text-2xl font-semibold text-stone-900">샘플 화보 편집</h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            핀을 찍거나 영역을 칠한 뒤 색조를 골라보세요. 데모는 브라우저에서 선택 부분의 색만 바꿔요.
          </p>
        </div>
        <fieldset disabled={isGenerating} className="min-w-0 space-y-6 p-5 sm:p-8">
          <legend className="sr-only">샘플 화보 편집 도구</legend>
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
                  className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-3 text-sm focus-visible:outline-wine-700 ${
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
            disabled={pins.length === 0}
            isLoading={isGenerating}
            label="선택 영역 색조 미리보기"
            loadingLabel="미리보기를 만드는 중…"
          />
          {pins.length === 0 && <p className="text-center text-sm text-stone-600">사진에서 편집할 곳을 선택해주세요.</p>}
        </fieldset>
      </section>
      <div id="demo-result" className="scroll-mt-6">
        <ResultPanel demo history={history} error={error} isGenerating={isGenerating} onContinueEdit={continueEdit} />
      </div>
    </div>
  );
}
