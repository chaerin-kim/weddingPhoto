'use client';

import { ChangeEvent, useRef } from 'react';
import { FilePreview } from './file-preview';
import { MAX_FILE_SIZE } from '@/lib/constants';

interface UploadCardProps {
  title: string;
  description: string;
  imagePreview: string | null;
  onImageChange: (base64: string) => void;
  onImageRemove: () => void;
  accept?: string;
  guidelines?: string[];
  step?: string;
  optional?: boolean;
  bare?: boolean;
}

export function UploadCard({
  title,
  description,
  imagePreview,
  onImageChange,
  onImageRemove,
  accept = 'image/jpeg,image/png,image/webp',
  guidelines,
  step,
  optional,
  bare,
}: UploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      alert('JPG, PNG, WebP 이미지만 업로드할 수 있습니다.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      alert('이미지는 5MB 이하로 업로드해주세요.');
      return;
    }

    try {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        onImageChange(result);
      };
      reader.onerror = () => alert('파일을 읽을 수 없습니다.');
      reader.readAsDataURL(file);
    } catch (error) {
      alert('파일을 읽을 수 없습니다.');
    }
  };

  const body = (
    <>
      {title && (
        <div className="mb-1 flex items-center gap-3">
          {step && (
            <span className="font-display text-xs tracking-[0.2em] text-wine-700">
              {step}
            </span>
          )}
          <h3 className="font-display text-lg font-semibold text-stone-900">
            {title}
            {optional && (
              <span className="ml-2 text-xs font-normal tracking-wide text-stone-400">
                선택
              </span>
            )}
          </h3>
        </div>
      )}
      {description && <p className="mb-5 text-sm text-stone-500">{description}</p>}

      <div className="space-y-4">
        {imagePreview ? (
          <FilePreview imageUrl={imagePreview} onRemove={onImageRemove} alt={title || '업로드 이미지'} />
        ) : (
          <button
            onClick={() => inputRef.current?.click()}
            className="group w-full rounded-sm border border-wine-200 bg-wine-50/30 py-10 text-sm font-medium uppercase tracking-wide text-stone-500 transition-colors hover:border-black hover:bg-transparent"
            type="button"
          >
            <span className="mb-2 block">
              <UploadIcon className="mx-auto h-6 w-6 text-wine-500 transition-transform group-hover:-translate-y-0.5" />
            </span>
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

      {guidelines && (
        <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-stone-400">
          {guidelines.map((guide, idx) => (
            <li key={idx} className="flex gap-2">
              <span className="text-wine-400">·</span>
              {guide}
            </li>
          ))}
        </ul>
      )}
    </>
  );

  if (bare) return <div>{body}</div>;

  return (
    <div className="rounded-sm border border-black/10 bg-white p-7 sm:p-8">
      {body}
    </div>
  );
}

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" x2="12" y1="3" y2="15" />
    </svg>
  );
}
