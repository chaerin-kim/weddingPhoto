'use client';

import { useState } from 'react';
import { UploadCard } from '@/components/wedding/upload-card';
import { DressSelector } from '@/components/wedding/dress-selector';
import { PromptInput } from '@/components/wedding/prompt-input';
import { GenerateButton } from '@/components/wedding/generate-button';
import { ResultPanel } from '@/components/wedding/result-panel';
import { PinAnnotator } from '@/components/wedding/pin-annotator';
import { DemoEditor } from '@/components/wedding/demo-editor';
import { PortraitStudio } from '@/components/wedding/portrait-studio';
import Image from 'next/image';
import { DEMO_PHOTO } from '@/lib/demo';
import { useEditHistory } from '@/lib/use-edit-history';
import { compositeWithMasks, maskToBlackWhiteDataUrl } from '@/lib/composite';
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
    if (validPins.length === 0) {
      setError('최소 1개 이상의 코멘트 핀을 남겨주세요.');
      return;
    }

    setIsGenerating(true);

    try {
      const payloadPins: AnnotationPin[] = await Promise.all(
        validPins.map(async ({ maskDataUrl, ...pin }) => ({
          ...pin,
          maskImageBase64: maskDataUrl ? await maskToBlackWhiteDataUrl(maskDataUrl) : undefined,
        }))
      );

      const requestBody: GeneratePinRequest = {
        mode: 'pin',
        baseImageBase64: pinBaseImage,
        pins: payloadPins,
        userPrompt: pinUserPrompt || undefined,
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
          blendMode !== 'none' && !pinUserPrompt.trim() && validPins.every((pin) => pin.maskDataUrl);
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

  const canGeneratePin = !!pinBaseImage && pins.some((pin) => pin.comment.trim().length > 0);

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
    <div className="min-h-screen bg-ivory">
      {/* Accent strip */}
      <div className="h-1.5 w-full bg-wine-700" />

      {/* Header — full-bleed black band */}
      <header className="bg-black px-4 py-12 text-center sm:py-16">
        <div className="mx-auto max-w-2xl">
          <p className="mb-4 font-display text-xs font-medium uppercase tracking-[0.4em] text-wine-400">
            AI Wedding Studio
          </p>
          <h1 className="mb-5 font-display text-4xl font-semibold leading-tight text-ivory sm:text-5xl">
            우리 둘만의
            <br />
            웨딩 화보
          </h1>
          <div className="mb-5 flex items-center justify-center gap-3">
            <span className="h-px w-12 bg-white/15" />
            <HeartIcon className="h-3.5 w-3.5 text-wine-500" />
            <span className="h-px w-12 bg-white/15" />
          </div>
          <p className="text-base leading-relaxed text-white/50">
            사진 한 장이면 충분해요.
            <br className="sm:hidden" /> 드레스와 분위기를 골라 두 분만의 화보를 미리 만나보세요.
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-4 py-8 sm:py-12">
        <div className="mx-auto max-w-2xl space-y-6">
          {uiMode !== 'demo' && (
            <section className="flex items-center gap-4 overflow-hidden rounded-2xl border border-wine-200/70 bg-gradient-to-br from-white to-wine-50 p-3 shadow-card sm:gap-6 sm:p-4">
              <Image src={DEMO_PHOTO} alt="" width={80} height={105} className="h-24 w-16 shrink-0 rounded-lg object-cover object-[50%_25%] sm:h-28 sm:w-20" />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-lg font-semibold text-stone-900">샘플 사진으로 먼저 체험하기</h2>
                <p className="mt-1 text-sm text-stone-600">사진 업로드나 API 키 없이 편집을 시작해보세요.</p>
                <button
                  type="button"
                  onClick={() => {
                    setHasOpenedDemo(true);
                    setUiMode('demo');
                    requestAnimationFrame(() => document.getElementById('demo-heading')?.focus());
                  }}
                  className="mt-3 rounded-lg bg-wine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-wine-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wine-700"
                >
                  데모 열기 <span aria-hidden="true">↗</span>
                </button>
              </div>
            </section>
          )}
          {/* Mode Tabs */}
          <div role="group" aria-label="편집 모드" className="grid grid-cols-2 gap-1.5 rounded-xl border border-black/10 bg-white p-1.5 sm:flex">
            <button
              type="button"
              aria-pressed={uiMode === 'studio'}
              onClick={() => setUiMode('studio')}
              className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-medium ${uiMode === 'studio' ? 'bg-wine-700 text-white' : 'text-stone-600 hover:text-black'}`}
            >
              화보 스튜디오
            </button>
            <button
              type="button"
              aria-pressed={uiMode === 'pin'}
              onClick={() => setUiMode('pin')}
              className={`flex-1 rounded-sm px-4 py-2.5 text-sm font-medium transition-colors ${
                uiMode === 'pin' ? 'bg-black text-white' : 'text-stone-500 hover:text-black'
              }`}
            >
              핀 코멘트 모드
            </button>
            <button
              type="button"
              aria-pressed={uiMode === 'simple'}
              onClick={() => setUiMode('simple')}
              className={`flex-1 rounded-sm px-4 py-2.5 text-sm font-medium transition-colors ${
                uiMode === 'simple' ? 'bg-black text-white' : 'text-stone-500 hover:text-black'
              }`}
            >
              간단 모드
            </button>
            {hasOpenedDemo && (
              <button
                type="button"
                onClick={() => setUiMode('demo')}
                aria-pressed={uiMode === 'demo'}
                className={`flex-1 rounded-sm px-3 py-2.5 text-sm font-medium ${uiMode === 'demo' ? 'bg-wine-700 text-white' : 'text-stone-600 hover:text-black'}`}
              >
                샘플 데모
              </button>
            )}
          </div>

          {hasOpenedDemo && <div hidden={uiMode !== 'demo'}><DemoEditor /></div>}
          <div hidden={uiMode !== 'studio'}>
            <PortraitStudio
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
                  원하는 느낌의 사진을 올리고, 바꾸고 싶은 부분을 클릭해 코멘트와 참고 이미지를 남겨주세요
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

      {/* Footer — full-bleed black band */}
      <footer className="bg-black px-4 py-10 text-center">
        <p className="font-display text-xs uppercase tracking-[0.3em] text-white/40">
          업로드된 사진은 화보 생성에만 사용됩니다
        </p>
      </footer>
    </div>
  );
}

function scrollAfterRender(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
}

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
    </svg>
  );
}
