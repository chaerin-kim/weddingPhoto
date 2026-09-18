'use client';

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
    <div className="rounded-sm border border-black/10 bg-white p-7 sm:p-8">
      <div className="mb-1 flex items-center gap-3">
        <span className="font-display text-xs tracking-[0.2em] text-wine-700">STEP 02</span>
        <h3 className="font-display text-lg font-semibold text-stone-900">드레스 선택</h3>
      </div>
      <p className="mb-5 text-sm text-stone-500">
        마음에 드는 드레스를 고르거나 직접 업로드하세요
      </p>

      {/* Tabs */}
      <div className="mb-6 flex gap-6 border-b border-black/10">
        <button
          onClick={() => onModeChange('preset')}
          className={cn(
            '-mb-px border-b-2 pb-2 text-sm font-medium uppercase tracking-wide transition-colors',
            mode === 'preset'
              ? 'border-black text-black'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          )}
          type="button"
        >
          추천 드레스
        </button>
        <button
          onClick={() => onModeChange('upload')}
          className={cn(
            '-mb-px border-b-2 pb-2 text-sm font-medium uppercase tracking-wide transition-colors',
            mode === 'upload'
              ? 'border-black text-black'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          )}
          type="button"
        >
          내 드레스 업로드
        </button>
      </div>

      {/* Content */}
      {mode === 'preset' ? (
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {DRESS_PRESETS.map((dress) => (
            <button
              key={dress.id}
              onClick={() => onPresetSelect(dress.id)}
              className={cn(
                'group relative overflow-hidden rounded-sm border transition-all',
                selectedPresetId === dress.id
                  ? 'border-black ring-1 ring-black ring-offset-2 ring-offset-white'
                  : 'border-black/10 hover:border-wine-400'
              )}
              type="button"
            >
              <div className="relative aspect-[3/4] overflow-hidden bg-wine-50">
                <img
                  src={dress.imageUrl}
                  alt={dress.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
              <div className="bg-white p-2.5">
                <p className="truncate text-xs font-medium text-stone-700">{dress.name}</p>
              </div>
              {selectedPresetId === dress.id && (
                <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black text-white shadow">
                  <CheckIcon />
                </div>
              )}
            </button>
          ))}
        </div>
      ) : (
        <UploadCard
          bare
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
      )}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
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
