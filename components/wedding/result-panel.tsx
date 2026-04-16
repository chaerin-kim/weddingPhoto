'use client';

import { downloadBase64Image } from '@/lib/download';

interface ResultPanelProps {
  imageBase64: string | null;
  imageMimeType?: string;
  error: string | null;
}

export function ResultPanel({ imageBase64, imageMimeType = 'image/png', error }: ResultPanelProps) {
  if (!imageBase64 && !error) return null;

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-neutral-900 mb-4">생성 결과</h3>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          {error}
        </div>
      )}

      {imageBase64 && (
        <div className="space-y-4">
          <div className="relative rounded-xl overflow-hidden border border-neutral-200">
            <img
              src={`data:${imageMimeType};base64,${imageBase64}`}
              alt="Generated wedding photo"
              className="w-full h-auto"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => downloadBase64Image(imageBase64)}
              className="flex-1 py-3 bg-neutral-900 text-white rounded-xl font-medium hover:bg-neutral-800 transition-colors"
              type="button"
            >
              다운로드
            </button>
            <button
              onClick={() => window.location.reload()}
              className="flex-1 py-3 border-2 border-neutral-900 text-neutral-900 rounded-xl font-medium hover:bg-neutral-50 transition-colors"
              type="button"
            >
              다시 생성
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
