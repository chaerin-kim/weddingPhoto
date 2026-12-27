'use client';

import { useImperativeHandle, useState, type Ref } from 'react';
import { loadImage } from '@/lib/composite';
import { closestPortraitRatio, MAKEUP_STYLES, PORTRAIT_EXPRESSIONS, PORTRAIT_PROMPT_LIMIT, RETOUCH_LEVELS } from '@/lib/portrait';
import type { PhotoResult } from '@/lib/use-edit-history';
import { STUDIO_MOODS, WEDDING_SAMPLES } from '@/lib/wedding-samples';
import type { BoardAction } from '@/lib/wedding-board';
import type { GeneratePortraitRequest, GenerateWeddingResponse, MakeupStyle, PortraitExpression, PortraitSubjectCount, RetouchLevel } from '@/types/wedding';
import { GenerateButton } from './generate-button';
import { UploadCard } from './upload-card';
import { WeddingSamplePicker, type WeddingSampleMode } from './wedding-sample-picker';

interface PortraitStudioProps {
  ref?: Ref<PortraitStudioHandle>;
  isGenerating: boolean;
  onGeneratingChange: (generating: boolean) => void;
  onError: (message: string | null) => void;
  onResult: (result: PhotoResult) => void;
}

export type PortraitStudioHandle = { startFromBoard: (action: BoardAction) => void };

function choiceClass(selected: boolean) {
  return `rounded-lg border px-2.5 py-2.5 text-sm focus-visible:outline-archive-rose-ink ${
    selected ? 'border-archive-sky bg-archive-frost font-semibold text-archive-ink' : 'border-archive-line text-stone-700 hover:bg-archive-frost'
  }`;
}

export function PortraitStudio({ ref, isGenerating, onGeneratingChange, onError, onResult }: PortraitStudioProps) {
  const [mode, setMode] = useState<'studio' | 'retouch'>('studio');
  const [sampleModes, setSampleModes] = useState<Record<PortraitSubjectCount, WeddingSampleMode>>({ 1: 'mood', 2: 'mood' });
  const [subjectCount, setSubjectCount] = useState<PortraitSubjectCount>(2);
  const [moodIds, setMoodIds] = useState<Partial<Record<PortraitSubjectCount, string>>>({});
  const [sampleIds, setSampleIds] = useState<Partial<Record<PortraitSubjectCount, string>>>({});
  const [uploadedSamples, setUploadedSamples] = useState<Partial<Record<PortraitSubjectCount, string | null>>>({});
  const [face, setFace] = useState<string | null>(null);
  const [partnerFace, setPartnerFace] = useState<string | null>(null);
  const [alternate, setAlternate] = useState<string | null>(null);
  const [makeup, setMakeup] = useState<MakeupStyle>('natural');
  const [retouch, setRetouch] = useState<RetouchLevel>('light');
  const [expression, setExpression] = useState<PortraitExpression>('keep');
  const [editingPrompt, setEditingPrompt] = useState('');
  useImperativeHandle(ref, () => ({
    startFromBoard(action) {
      setMode('studio');
      if (action.kind === 'sample') {
        setSubjectCount(action.people);
        setSampleModes((current) => ({ ...current, [action.people]: 'gallery' }));
        setSampleIds((current) => ({ ...current, [action.people]: action.id }));
      } else {
        const people = action.people ?? 2;
        setSubjectCount(people);
        setSampleModes((current) => ({ ...current, [people]: 'mood' }));
        setMoodIds((current) => ({ ...current, [people]: action.id }));
        const prompt = action.prompt;
        if (!prompt) return;
        setEditingPrompt((current) => {
          if (current.includes(prompt)) return current;
          const combined = [current.trim(), prompt].filter(Boolean).join('\n');
          return combined.length <= PORTRAIT_PROMPT_LIMIT ? combined : current;
        });
      }
    },
  }), []);
  const isStudio = mode === 'studio';
  const isCouple = isStudio && subjectCount === 2;
  const sampleMode = sampleModes[subjectCount];
  const moodId = moodIds[subjectCount] ?? null;
  const sampleId = sampleIds[subjectCount] ?? null;
  const uploadedSample = uploadedSamples[subjectCount] ?? null;
  const sample = sampleMode === 'gallery' ? WEDDING_SAMPLES.find(({ id }) => id === sampleId) : undefined;
  const mood = isStudio && sampleMode === 'mood' ? STUDIO_MOODS.find(({ id, people }) => id === moodId && people === subjectCount) : undefined;
  const studioSample = mood ? { studioMoodId: mood.id }
    : sample ? { samplePresetId: sample.id }
      : sampleMode === 'upload' && uploadedSample ? { sampleImageBase64: uploadedSample } : null;
  const source = isStudio ? (sampleMode === 'upload' ? uploadedSample : sample?.imageUrl ?? null) : face;
  const hasEdits = makeup !== 'none' || retouch !== 'none' || expression !== 'keep' || Boolean(editingPrompt.trim());
  const canGenerate = Boolean(face && (!isCouple || partnerFace) && (isStudio ? studioSample : hasEdits));
  const disabledReason = !studioSample && isStudio
    ? (sampleMode === 'mood' ? '촬영 무드를 골라주세요.' : '웨딩 샘플을 고르거나 업로드해주세요.')
    : isCouple && (!face || !partnerFace)
      ? '샘플 속 왼쪽과 오른쪽에 사용할 얼굴 사진을 각각 올려주세요.'
      : !face
        ? '본인 사진을 올려주세요.'
        : '표정, 메이크업, 피부 보정 또는 추가 요청을 하나 이상 지정해주세요.';

  async function generate() {
    if (!canGenerate || !face || isGenerating) return;
    onError(null);
    onGeneratingChange(true);

    try {
      const image = mood ? null : await loadImage(source ?? face);
      const shared = {
        faceImageBase64: face,
        makeup,
        retouch,
        expression,
        editingPrompt: editingPrompt.trim() || undefined,
        aspectRatio: mood?.aspectRatio ?? (image ? closestPortraitRatio(image.naturalWidth, image.naturalHeight) : '2:3' as const),
      };
      const request: GeneratePortraitRequest = isStudio && studioSample
        ? {
          ...shared,
          mode,
          subjectCount,
          ...studioSample,
          alternateFaceImageBase64: isCouple ? undefined : alternate ?? undefined,
          partnerFaceImageBase64: isCouple ? partnerFace ?? undefined : undefined,
        }
        : { ...shared, mode: 'retouch' };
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
        sourceLabel: isStudio && source ? '웨딩 샘플' : undefined,
        moodLabel: mood?.label,
        identityReference: isStudio ? face : undefined,
        partnerIdentityReference: isCouple ? partnerFace ?? undefined : undefined,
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
    <section className="overflow-hidden rounded-2xl border border-archive-line bg-archive-paper shadow-[0_14px_32px_-28px_#2d3a4755]">
      <div className="border-b border-archive-line bg-archive-cream px-5 py-6 sm:px-8">
        <h2 id="portrait-studio-heading" tabIndex={-1} className="font-display text-2xl font-semibold text-stone-900">웨딩 화보 스튜디오</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">촬영 무드나 참고 사진을 골라 화보를 만들고, 원하는 표정과 메이크업을 더해보세요.</p>
      </div>

      <fieldset disabled={isGenerating} className="min-w-0 space-y-6 p-5 sm:p-8">
        <legend className="sr-only">웨딩 화보 제작 옵션</legend>
        <div role="group" aria-label="작업 방식" className="grid grid-cols-2 gap-2">
          <button type="button" className={choiceClass(isStudio)} aria-pressed={isStudio} onClick={() => setMode('studio')}>샘플처럼 만들기</button>
          <button type="button" className={choiceClass(!isStudio)} aria-pressed={!isStudio} onClick={() => setMode('retouch')}>내 사진 보정만</button>
        </div>

        {isStudio && (
          <WeddingSamplePicker
            mode={sampleMode}
            onModeChange={(value) => setSampleModes((current) => ({ ...current, [subjectCount]: value }))}
            subjectCount={subjectCount}
            onSubjectCountChange={setSubjectCount}
            selectedId={sampleId}
            onSelect={(id) => setSampleIds((current) => ({ ...current, [subjectCount]: id }))}
            uploadedImage={uploadedSample}
            onUpload={(image) => setUploadedSamples((current) => ({ ...current, [subjectCount]: image }))}
            moodId={moodId}
            onMoodChange={(id) => setMoodIds((current) => ({ ...current, [subjectCount]: id }))}
          />
        )}
        {isCouple ? (
          <div className="space-y-3 rounded-xl border border-archive-line bg-archive-lilac/65 p-4">
            <p className="text-sm text-stone-700">완성 사진을 바라볼 때의 왼쪽과 오른쪽을 기준으로, 한 사람씩 나온 사진을 올려주세요.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <UploadCard bare title="왼쪽 인물 사진" description="" imagePreview={face} onImageChange={setFace} onImageRemove={() => setFace(null)} />
              <UploadCard bare title="오른쪽 인물 사진" description="" imagePreview={partnerFace} onImageChange={setPartnerFace} onImageRemove={() => setPartnerFace(null)} />
            </div>
          </div>
        ) : (
          <UploadCard bare title="본인 사진" description="필터가 약하고 이목구비가 선명한 사진을 추천해요." imagePreview={face} onImageChange={setFace} onImageRemove={() => setFace(null)} />
        )}

        {isStudio && !isCouple && (
          <details className="rounded-xl border border-stone-200 px-4 py-3">
            <summary className="cursor-pointer text-sm font-medium text-stone-700">다른 각도 사진 추가 {alternate ? '· 등록됨' : '(선택)'}</summary>
            <div className="pt-3">
              <UploadCard bare title="" description="샘플이 옆모습이라면 같은 사람의 옆모습 사진을 추가해보세요." imagePreview={alternate} onImageChange={setAlternate} onImageRemove={() => setAlternate(null)} />
            </div>
          </details>
        )}

        <div className="space-y-3 border-t border-stone-200 pt-5">
          <h3 id="expression-heading" className="text-sm font-semibold text-stone-800">표정</h3>
          <div role="group" aria-labelledby="expression-heading" className="grid grid-cols-3 gap-2">
            {(Object.keys(PORTRAIT_EXPRESSIONS) as PortraitExpression[]).map((value) => (
              <button key={value} type="button" aria-pressed={expression === value} onClick={() => setExpression(value)} className={choiceClass(expression === value)}>{sampleMode === 'mood' && isStudio && value === 'keep' ? '무드에 맞춤' : PORTRAIT_EXPRESSIONS[value].label}</button>
            ))}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="portrait-editing-prompt" className="block text-sm font-medium text-stone-700">
              추가 요청 <span className="font-normal text-stone-500">(선택)</span>
            </label>
            <textarea
              id="portrait-editing-prompt"
              rows={2}
              maxLength={PORTRAIT_PROMPT_LIMIT}
              value={editingPrompt}
              onChange={(event) => setEditingPrompt(event.currentTarget.value)}
              placeholder={isCouple ? '예: 두 사람 모두 살짝 웃고, 오른쪽 인물은 카메라를 바라봐 줘' : isStudio ? '예: 입꼬리만 살짝 올리고, 조명은 따뜻하게' : '예: 치아가 보이지 않게 살짝 웃고, 시선은 카메라 쪽으로'}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base text-stone-800 focus:border-archive-rose focus:outline-archive-rose-ink sm:text-sm"
            />
          </div>
        </div>

        <div className="space-y-2">
          <h3 id="makeup-heading" className="text-sm font-semibold text-stone-800">{isCouple ? '왼쪽 인물 메이크업' : '메이크업'}</h3>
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

        <GenerateButton onClick={generate} isLoading={isGenerating} disabled={!canGenerate} label={isStudio ? (sampleMode === 'mood' ? '이 무드로 화보 만들기' : '샘플 구도로 화보 만들기') : '메이크업·보정 적용하기'} loadingLabel="사진을 만드는 중…" />
        {!canGenerate && <p className="text-center text-sm text-stone-600">{disabledReason}</p>}
      </fieldset>
    </section>
  );
}
