'use client';

import { ChangeEvent, useRef } from 'react';
import { FilePreview } from './file-preview';

interface UploadCardProps {
  title: string;
  description: string;
  imagePreview: string | null;
  onImageChange: (base64: string) => void;
  onImageRemove: () => void;
  accept?: string;
  guidelines?: string[];
}

export function UploadCard({
  title,
  description,
  imagePreview,
  onImageChange,
  onImageRemove,
  accept = 'image/*',
  guidelines,
}: UploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        onImageChange(result);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      alert('파일을 읽을 수 없습니다.');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-neutral-900 mb-2">{title}</h3>
      <p className="text-sm text-neutral-600 mb-4">{description}</p>

      {guidelines && (
        <div className="mb-4 p-3 bg-neutral-50 rounded-lg">
          <p className="text-xs font-medium text-neutral-700 mb-2">업로드 가이드</p>
          <ul className="text-xs text-neutral-600 space-y-1">
            {guidelines.map((guide, idx) => (
              <li key={idx}>• {guide}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-4">
        {imagePreview ? (
          <FilePreview imageUrl={imagePreview} onRemove={onImageRemove} alt={title} />
        ) : (
          <button
            onClick={() => inputRef.current?.click()}
            className="w-full py-8 border-2 border-dashed border-neutral-300 rounded-xl hover:border-neutral-400 hover:bg-neutral-50 transition-colors text-neutral-600 text-sm font-medium"
            type="button"
          >
            클릭하여 이미지 업로드
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          className="hidden"
        />
      </div>
    </div>
  );
}
