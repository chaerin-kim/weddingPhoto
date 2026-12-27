'use client';

import { useRef, useState } from 'react';
import { UploadCard } from '@/components/wedding/upload-card';
import { DressSelector } from '@/components/wedding/dress-selector';
import { PromptInput } from '@/components/wedding/prompt-input';
import { GenerateButton } from '@/components/wedding/generate-button';
import { ResultPanel } from '@/components/wedding/result-panel';
import { PinAnnotator } from '@/components/wedding/pin-annotator';
import { DemoEditor } from '@/components/wedding/demo-editor';
import { PortraitStudio, type PortraitStudioHandle } from '@/components/wedding/portrait-studio';
import { WeddingBoard } from '@/components/wedding/wedding-board';
import type { BoardAction } from '@/lib/wedding-board';
import { useEditHistory } from '@/lib/use-edit-history';
import { compositeWithMasks, loadImage, maskToBlackWhiteDataUrl } from '@/lib/composite';
import {
  AnnotationPin,
  BlendMode,
  GeneratePinRequest,
  GenerateWeddingRequest,
  GenerateWeddingResponse,
} from '@/types/wedding';

const BLEND_OPTIONS: { id: BlendMode; label: string; description: string }[] = [
  {
    id: 'natural',
    label: '자연스럽게',
    description:
      '선택 밖 영역은 원본을 쓰되, 새로 바뀐 영역의 조명과 색감에 맞춰 톤을 보정하고 경계를 부드럽게 섞어요. 배경 변경처럼 분위기가 바뀌는 수정에 추천해요.',
  },
  {
    id: 'strict',
    label: '엄격하게',
    description:
      '선택 밖 영역을 원본 그대로 고정해요. 옷 색이나 소품처럼 일부만 바꾸고 나머지는 절대 건드리고 싶지 않을 때 좋아요.',
  },
  {
    id: 'none',
    label: 'AI 결과 그대로',
    description:
      '합성하지 않고 AI가 만든 결과를 그대로 보여줘요. 가장 자연스럽게 어울리지만 선택 밖 영역도 조금 달라질 수 있어요.',
  },
];

export default function HomePage() {
  const [activeView, setActiveView] = useState<'board' | 'studio'>('board');
  const portrait = useRef<PortraitStudioHandle>(null);
  const boardScroll = useRef(0);
  const [uiMode, setUiMode] = useState<'studio' | 'simple' | 'pin' | 'demo'>('studio');
  const [hasOpenedDemo, setHasOpenedDemo] = useState(false);

  const [faceImage, setFaceImage] = useState<string | null>(null);
  const [dressMode, setDressMode] = useState<'preset' | 'upload'>('preset');
  const [selectedDressId, setSelectedDressId] = useState<string | null>('dress-01');
  const [uploadedDressImage, setUploadedDressImage] = useState<string | null>(null);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [userPrompt, setUserPrompt] = useState('');

  const [pinBaseImage, setPinBaseImage] = useState<string | null>(null);
  const [pins, setPins] = useState<AnnotationPin[]>([]);
  const [pinUserPrompt, setPinUserPrompt] = useState('');
  const [blendMode, setBlendMode] = useState<BlendMode>('natural');

  const history = useEditHistory();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function showBoard() {
    const position = activeView === 'studio' ? boardScroll.current : 0;
    setActiveView('board');
    requestAnimationFrame(() => window.scrollTo({ top: position }));
  }

  function showStudio(action?: BoardAction) {
    if (activeView === 'board') boardScroll.current = window.scrollY;
    if (action) {
      portrait.current?.startFromBoard(action);
      setUiMode('studio');
      setError(null);
    }
    setActiveView('studio');
    requestAnimationFrame(() => {
      if (action) document.getElementById('portrait-studio-heading')?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    });
  }

  const handleGenerate = async () => {
    setError(null);

    // Validation
    if (!faceImage) {
      setError('얼굴 사진을 먼저 업로드해주세요.');
      return;
    }

    if (dressMode === 'upload' && !uploadedDressImage) {
      setError('드레스 업로드 모드에서는 드레스 이미지를 넣어야 해요.');
      return;
    }

    if (dressMode === 'preset' && !selectedDressId) {
      setError('드레스를 선택해주세요.');
      return;
    }

    setIsGenerating(true);

    try {
      const requestBody: GenerateWeddingRequest = {
        faceImageBase64: faceImage,
        dressMode,
        dressPresetId: dressMode === 'preset' ? selectedDressId || undefined : undefined,
        dressImageBase64: uploadedDressImage ?? undefined,
        referenceImageBase64: referenceImage ?? undefined,
        userPrompt: userPrompt || undefined,
      };

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data: GenerateWeddingResponse = await response.json();

      if (data.success && data.imageBase64) {
        history.record({ source: faceImage, base64: data.imageBase64, mimeType: data.imageMimeType || 'image/png' });
        scrollAfterRender('wedding-result');
      } else {
        setError(data.error || '이미지 생성에 실패했습니다.');
      }
    } catch (err) {
      console.error('Generation error:', err);
      setError('이미지 생성 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsGenerating(false);
    }
  };

  const canGenerate = faceImage && (dressMode === 'preset' ? selectedDressId : uploadedDressImage);

  const handleGeneratePin = async () => {
    setError(null);

    if (!pinBaseImage) {
      setError('기준 이미지를 먼저 업로드해주세요.');
      return;
    }

    const validPins = pins.filter((pin) => pin.comment.trim().length > 0);
    const overallRequest = pinUserPrompt.trim();
    if (validPins.length === 0 && !overallRequest) {
      setError('코멘트 핀을 추가하거나 전체 사진에 적용할 요청을 입력해주세요.');
      return;
    }

    setIsGenerating(true);

    try {
      const [base, payloadPins] = await Promise.all([
        loadImage(pinBaseImage),
        Promise.all(validPins.map(async ({ maskDataUrl, ...pin }) => ({
          ...pin,
          maskImageBase64: maskDataUrl ? await maskToBlackWhiteDataUrl(maskDataUrl) : undefined,
        }))),
      ]);

      const requestBody: GeneratePinRequest = {
        mode: 'pin',
        baseImageBase64: pinBaseImage,
        baseImageSize: { width: base.naturalWidth, height: base.naturalHeight },
        pins: payloadPins,
        userPrompt: overallRequest || undefined,
        blendMode,
      };

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data: GenerateWeddingResponse = await response.json();

      if (data.success && data.imageBase64) {
        let finalBase64 = data.imageBase64;
        let finalMime = data.imageMimeType || 'image/png';

        // Only when every instruction is region-bound and there is no global request can we
        // safely restore everything outside the painted regions from the original.
        const canComposite =
          blendMode !== 'none' && !overallRequest && validPins.every((pin) => pin.maskDataUrl);
        if (canComposite) {
          try {
            const natural = blendMode === 'natural';
            const composed = await compositeWithMasks(
              pinBaseImage,
              `data:${finalMime};base64,${finalBase64}`,
              validPins.map((pin) => pin.maskDataUrl as string),
              { harmonize: natural, feather: natural ? 0.009 : 0.004 }
            );
            if (composed) {
              finalBase64 = composed;
              finalMime = 'image/png';
            }
          } catch (compositeError) {
            console.error('Composite error:', compositeError);
          }
        }

        history.record({ source: pinBaseImage, base64: finalBase64, mimeType: finalMime });
        scrollAfterRender('wedding-result');
      } else {
        setError(data.error || '이미지 생성에 실패했습니다.');
      }
    } catch (err) {
      console.error('Generation error:', err);
      setError('이미지 생성 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsGenerating(false);
    }
  };

  const canGeneratePin = !!pinBaseImage && (Boolean(pinUserPrompt.trim()) || pins.some((pin) => pin.comment.trim().length > 0));

  const handleContinueEdit = () => {
    const result = history.selected;
    if (!result) return;
    setUiMode('pin');
    setPinBaseImage(`data:${result.mimeType};base64,${result.base64}`);
    setPins([]);
    setPinUserPrompt('');
    setError(null);
    scrollAfterRender('pin-annotator');
  };

  return (
    <div className="min-h-screen bg-archive-paper">
      <header className="sticky top-0 z-30 border-b border-archive-line bg-archive-cream/95 px-4 backdrop-blur sm:px-7 lg:px-10">
        <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-2">
          <button type="button" onClick={showBoard} className="shrink-0 font-display text-lg font-semibold tracking-tight text-archive-ink focus-visible:outline-archive-rose-ink sm:text-xl">웨딩 아카이브</button>
          <nav aria-label="앱 화면" className="flex flex-wrap justify-end gap-1.5 sm:gap-2">
            <button type="button" aria-current={activeView === 'board' ? 'page' : undefined} onClick={showBoard} className={`rounded-full px-3 py-2 text-xs font-semibold text-archive-ink focus-visible:outline-archive-rose-ink sm:text-sm ${activeView === 'board' ? 'bg-archive-frost ring-1 ring-inset ring-archive-sky' : 'hover:bg-archive-frost'}`}>무드보드</button>
            <button type="button" aria-current={activeView === 'studio' ? 'page' : undefined} onClick={() => showStudio()} className="rounded-full bg-archive-ink px-3 py-2 text-xs font-semibold text-white hover:bg-archive-rose-ink focus-visible:outline-archive-rose-ink sm:px-4 sm:text-sm">화보 만들기</button>
          </nav>
        </div>
      </header>

      <div hidden={activeView !== 'board'}><WeddingBoard onCreate={showStudio} isGenerating={isGenerating} /></div>

      {/* Main Content */}
      <main hidden={activeView !== 'studio'} className="px-4 py-5 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Mode Tabs */}
          <div role="group" aria-label="편집 모드" className="grid grid-cols-2 gap-1.5 rounded-xl border border-archive-line bg-archive-cream/50 p-1.5 sm:flex">
            <button
              type="button"
              aria-pressed={uiMode === 'studio'}
              onClick={() => setUiMode('studio')}
              className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-medium ${uiMode === 'studio' ? 'bg-archive-ink text-white' : 'text-archive-muted hover:bg-archive-frost'}`}
            >
              화보 스튜디오
            </button>
            <button
              type="button"
              aria-pressed={uiMode === 'pin'}
              onClick={() => setUiMode('pin')}
              className={`flex-1 rounded-sm px-4 py-2.5 text-sm font-medium transition-colors ${
                uiMode === 'pin' ? 'bg-archive-ink text-white' : 'text-archive-muted hover:bg-archive-frost'
              }`}
            >
              핀 코멘트 모드
            </button>
            <button
              type="button"
              aria-pressed={uiMode === 'simple'}
              onClick={() => setUiMode('simple')}
              className={`flex-1 rounded-sm px-4 py-2.5 text-sm font-medium transition-colors ${
                uiMode === 'simple' ? 'bg-archive-ink text-white' : 'text-archive-muted hover:bg-archive-frost'
              }`}
            >
              간단 모드
            </button>
            <button
              type="button"
              onClick={() => {
                setHasOpenedDemo(true);
                setUiMode('demo');
              }}
              aria-pressed={uiMode === 'demo'}
              className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-medium ${uiMode === 'demo' ? 'bg-archive-ink text-white' : 'text-archive-muted hover:bg-archive-frost'}`}
            >
              색조 연습
            </button>
          </div>

          {hasOpenedDemo && <div hidden={uiMode !== 'demo'}><DemoEditor /></div>}
          <div hidden={uiMode !== 'studio'}>
            <PortraitStudio
              ref={portrait}
              isGenerating={isGenerating}
              onGeneratingChange={setIsGenerating}
              onError={(message) => {
                setError(message);
                if (message) scrollAfterRender('wedding-result');
              }}
              onResult={(result) => {
                history.record(result);
                scrollAfterRender('wedding-result');
              }}
            />
          </div>
          {uiMode !== 'demo' && (
            <>
          {uiMode === 'simple' && (
            <>
              {/* Face Upload */}
              <UploadCard
                step="STEP 01"
                title="얼굴 사진 업로드"
                description="본인의 얼굴 사진을 업로드하세요"
                imagePreview={faceImage}
                onImageChange={setFaceImage}
                onImageRemove={() => setFaceImage(null)}
                guidelines={[
                  '정면 또는 45도 각도 추천',
                  '얼굴이 너무 가려지지 않은 사진',
                  '셀카 왜곡이 심하지 않은 사진 권장',
                  '조명이 어둡거나 필터가 강한 사진은 피할 것',
                ]}
              />

              {/* Dress Selection */}
              <DressSelector
                mode={dressMode}
                onModeChange={setDressMode}
                selectedPresetId={selectedDressId}
                onPresetSelect={setSelectedDressId}
                uploadedImage={uploadedDressImage}
                onUploadedImageChange={setUploadedDressImage}
                onUploadedImageRemove={() => setUploadedDressImage(null)}
              />

              {/* Reference Image Upload */}
              <UploadCard
                step="STEP 03"
                optional
                title="참고 이미지"
                description="원하는 웨딩 사진 스타일을 참고 이미지로 업로드하세요"
                imagePreview={referenceImage}
                onImageChange={setReferenceImage}
                onImageRemove={() => setReferenceImage(null)}
                guidelines={[
                  '참고 이미지는 스타일/구도/조명/분위기 참고용',
                  '웨딩 촬영 예시 이미지가 더 적합',
                  '너무 복잡한 군중 사진보다는 단순한 구도 권장',
                ]}
              />

              {/* Prompt Input */}
              <PromptInput value={userPrompt} onChange={setUserPrompt} />

              {/* Generate Button */}
              <GenerateButton
                onClick={handleGenerate}
                isLoading={isGenerating}
                disabled={!canGenerate}
              />
            </>
          )}
          {uiMode === 'pin' && (
            <>
              {/* Pin Comment Annotator */}
              <div id="pin-annotator" className="scroll-mt-6 rounded-sm border border-black/10 bg-white p-7 sm:p-8">
                <div className="mb-1 flex items-center gap-3">
                  <span className="font-display text-xs tracking-[0.2em] text-wine-700">STEP 01</span>
                  <h3 className="font-display text-lg font-semibold text-stone-900">기준 이미지에 코멘트 남기기</h3>
                </div>
                <p className="mb-5 text-sm text-stone-500">
                  특정 위치를 바꾸려면 핀이나 영역을 표시하세요. 배경 같은 전체 변경은 아래 요청란만 써도 돼요.
                </p>
                <PinAnnotator
                  baseImage={pinBaseImage}
                  onBaseImageChange={setPinBaseImage}
                  onBaseImageRemove={() => setPinBaseImage(null)}
                  pins={pins}
                  onPinsChange={setPins}
                />

                {pins.some((pin) => pin.maskDataUrl) && (
                  <div className="mt-6 border-t border-black/10 pt-5">
                    <p className="mb-2 text-sm font-medium text-stone-700">합성 방식</p>
                    <div className="flex rounded-sm border border-black/10 bg-white p-1">
                      {BLEND_OPTIONS.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setBlendMode(option.id)}
                          className={`flex-1 rounded-sm px-2 py-2 text-xs font-medium transition-colors ${
                            blendMode === option.id ? 'bg-black text-white' : 'text-stone-500 hover:text-black'
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-stone-400">
                      {BLEND_OPTIONS.find((option) => option.id === blendMode)?.description}
                    </p>
                  </div>
                )}
              </div>

              {/* Prompt Input */}
              <PromptInput value={pinUserPrompt} onChange={setPinUserPrompt} step="STEP 02" />

              {/* Generate Button */}
              <GenerateButton
                onClick={handleGeneratePin}
                isLoading={isGenerating}
                disabled={!canGeneratePin}
              />
            </>
          )}

          {/* Result Panel */}
          <div id="wedding-result" className="scroll-mt-6">
            <ResultPanel history={history} error={error} onContinueEdit={handleContinueEdit} isGenerating={isGenerating} />
          </div>
            </>
          )}
        </div>
      </main>

      <footer className="border-t border-archive-line bg-archive-cream px-4 py-7 text-center">
        <p className="text-xs text-archive-muted">
          업로드된 사진은 화보 생성에만 사용됩니다
        </p>
      </footer>
    </div>
  );
}

function scrollAfterRender(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
}
