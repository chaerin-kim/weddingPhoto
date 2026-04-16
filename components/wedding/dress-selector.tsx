'use client';

import { useState } from 'react';
import { DRESS_PRESETS } from '@/lib/constants';
import { UploadCard } from './upload-card';
import { cn } from '@/lib/utils';

interface DressSelectorProps {
  mode: 'preset' | 'upload';
  onModeChange: (mode: 'preset' | 'upload') => void;
  selectedPresetId: string | null;
  onPresetSelect: (id: string) => void;
  uploadedImage: string | null;
  onUploadedImageChange: (base64: string) => void;
  onUploadedImageRemove: () => void;
}

export function DressSelector({
  mode,
  onModeChange,
  selectedPresetId,
  onPresetSelect,
  uploadedImage,
  onUploadedImageChange,
  onUploadedImageRemove,
}: DressSelectorProps) {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-neutral-900 mb-4">드레스 선택</h3>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-neutral-200">
        <button
          onClick={() => onModeChange('preset')}
          className={cn(
            'px-4 py-2 text-sm font-medium transition-colors border-b-2',
            mode === 'preset'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-700'
          )}
          type="button"
        >
          추천 드레스 선택
        </button>
        <button
          onClick={() => onModeChange('upload')}
          className={cn(
            'px-4 py-2 text-sm font-medium transition-colors border-b-2',
            mode === 'upload'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-700'
          )}
          type="button"
        >
          내 드레스 업로드
        </button>
      </div>

      {/* Content */}
      {mode === 'preset' ? (
        <div className="grid grid-cols-3 gap-4">
          {DRESS_PRESETS.map((dress) => (
            <button
              key={dress.id}
              onClick={() => onPresetSelect(dress.id)}
              className={cn(
                'relative rounded-xl overflow-hidden border-2 transition-all hover:scale-105',
                selectedPresetId === dress.id
                  ? 'border-neutral-900 ring-2 ring-neutral-900 ring-offset-2'
                  : 'border-neutral-200 hover:border-neutral-300'
              )}
              type="button"
            >
              <div className="aspect-[3/4] bg-neutral-100 relative overflow-hidden">
                <img
                  src={dress.imageUrl}
                  alt={dress.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
              <div className="p-2 bg-white">
                <p className="text-xs font-medium text-neutral-900">{dress.name}</p>
              </div>
              {selectedPresetId === dress.id && (
                <div className="absolute top-2 right-2 bg-neutral-900 text-white rounded-full w-6 h-6 flex items-center justify-center">
                  <CheckIcon />
                </div>
              )}
            </button>
          ))}
        </div>
      ) : (
        <div>
          <UploadCard
            title=""
            description="원하는 드레스 이미지를 업로드하세요"
            imagePreview={uploadedImage}
            onImageChange={onUploadedImageChange}
            onImageRemove={onUploadedImageRemove}
            guidelines={[
              '정면에 가깝고 배경이 복잡하지 않은 드레스 사진 권장',
              '드레스가 잘 보이는 사진이 유리',
              '저화질 이미지는 지양',
            ]}
          />
        </div>
      )}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
