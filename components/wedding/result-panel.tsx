'use client';

import { downloadBase64Image } from '@/lib/download';

interface ResultPanelProps {
  imageBase64: string | null;
  imageMimeType?: string;
  error: string | null;
  onContinueEdit?: () => void;
}

export function ResultPanel({ imageBase64, imageMimeType = 'image/png', error, onContinueEdit }: ResultPanelProps) {
  if (!imageBase64 && !error) return null;

  return (
    <div className="rounded-sm border border-black/10 bg-white p-7 sm:p-8">
      <h3 className="mb-5 text-center font-display text-xl font-semibold text-stone-900">
        완성된 웨딩 화보
      </h3>

      {error && (
        <div className="rounded-sm border border-wine-200 bg-wine-50 p-4 text-sm text-wine-700">
          {error}
        </div>
      )}

      {imageBase64 && (
        <div className="space-y-5">
          <div className="overflow-hidden rounded-sm border-8 border-black">
            <img
              src={`data:${imageMimeType};base64,${imageBase64}`}
              alt="Generated wedding photo"
              className="h-auto w-full"
            />
          </div>

          {onContinueEdit && (
            <button
              onClick={onContinueEdit}
              className="w-full rounded-sm bg-wine-700 py-3 text-sm font-medium uppercase tracking-wide text-white transition-colors hover:bg-wine-800"
              type="button"
            >
              이 결과로 계속 수정하기
            </button>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => downloadBase64Image(imageBase64)}
              className="flex-1 rounded-sm bg-black py-3 text-sm font-medium uppercase tracking-wide text-white transition-colors hover:bg-wine-800"
              type="button"
            >
              다운로드
            </button>
            <button
              onClick={() => window.location.reload()}
              className="flex-1 rounded-sm border border-black py-3 text-sm font-medium uppercase tracking-wide text-black transition-colors hover:bg-black hover:text-white"
              type="button"
            >
              다시 만들기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
