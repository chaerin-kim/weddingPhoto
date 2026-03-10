'use client';

import { useState } from 'react';
import { UploadCard } from '@/components/wedding/upload-card';
import { DressSelector } from '@/components/wedding/dress-selector';
import { PromptInput } from '@/components/wedding/prompt-input';
import { GenerateButton } from '@/components/wedding/generate-button';
import { ResultPanel } from '@/components/wedding/result-panel';
import { GenerateWeddingRequest, GenerateWeddingResponse } from '@/types/wedding';

export default function HomePage() {
  const [faceImage, setFaceImage] = useState<string | null>(null);
  const [dressMode, setDressMode] = useState<'preset' | 'upload'>('preset');
  const [selectedDressId, setSelectedDressId] = useState<string | null>('dress-01');
  const [uploadedDressImage, setUploadedDressImage] = useState<string | null>(null);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [userPrompt, setUserPrompt] = useState('');
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setError(null);
    setResultImage(null);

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
      // Extract base64 from data URL
      const faceBase64 = faceImage.split(',')[1];
      const dressBase64 = uploadedDressImage ? uploadedDressImage.split(',')[1] : undefined;
      const refBase64 = referenceImage ? referenceImage.split(',')[1] : undefined;

      const requestBody: GenerateWeddingRequest = {
        faceImageBase64: faceBase64,
        dressMode,
        dressPresetId: dressMode === 'preset' ? selectedDressId || undefined : undefined,
        dressImageBase64: dressBase64,
        referenceImageBase64: refBase64,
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
        setResultImage(data.imageBase64);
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

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-neutral-900 mb-3">
            AI Wedding Photo Maker
          </h1>
          <p className="text-neutral-600 text-lg">
            드레스, 배경, 분위기를 선택하고 나만의 웨딩 화보를 빠르게 만들어보세요.
          </p>
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          {/* Face Upload */}
          <UploadCard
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
            title="참고 이미지 (선택)"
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

          {/* Result Panel */}
          <ResultPanel imageBase64={resultImage} error={error} />
        </div>
      </div>
    </div>
  );
}
