'use client';

import { ChangeEvent, MouseEvent, useRef, useState } from 'react';
import { AnnotationPin } from '@/types/wedding';

interface PinAnnotatorProps {
  baseImage: string | null;
  onBaseImageChange: (base64: string) => void;
  onBaseImageRemove: () => void;
  pins: AnnotationPin[];
  onPinsChange: (pins: AnnotationPin[]) => void;
}

export function PinAnnotator({
  baseImage,
  onBaseImageChange,
  onBaseImageRemove,
  pins,
  onPinsChange,
}: PinAnnotatorProps) {
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const baseInputRef = useRef<HTMLInputElement>(null);
  const pinImageInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleBaseFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onBaseImageChange(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleCanvasClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const yPercent = ((e.clientY - rect.top) / rect.height) * 100;
    const id = `pin-${Date.now()}`;
    onPinsChange([...pins, { id, xPercent, yPercent, comment: '' }]);
    setActivePinId(id);
  };

  const updatePin = (id: string, patch: Partial<AnnotationPin>) => {
    onPinsChange(pins.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePin = (id: string) => {
    onPinsChange(pins.filter((p) => p.id !== id));
    if (activePinId === id) setActivePinId(null);
  };

  const handlePinImageChange = (id: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updatePin(id, { referenceImageBase64: reader.result as string });
    reader.readAsDataURL(file);
  };

  const activePin = pins.find((p) => p.id === activePinId) ?? null;

  return (
    <div className="space-y-4">
      {baseImage ? (
        <div
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="relative w-full cursor-crosshair select-none overflow-hidden rounded-sm border border-black/10"
        >
          <img src={baseImage} alt="기준 이미지" className="block w-full" draggable={false} />

          {pins.map((pin, i) => (
            <button
              key={pin.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActivePinId(pin.id);
              }}
              style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
              className={`absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-[11px] font-bold text-white shadow-md transition-transform hover:scale-110 ${
                pin.id === activePinId ? 'bg-wine-700 ring-2 ring-wine-300' : 'bg-black/80'
              }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBaseImageRemove();
              onPinsChange([]);
            }}
            className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white hover:bg-wine-800"
            aria-label="기준 이미지 삭제"
          >
            <XIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <button
          onClick={() => baseInputRef.current?.click()}
          type="button"
          className="group w-full rounded-sm border border-wine-200 bg-wine-50/30 py-14 text-sm font-medium uppercase tracking-wide text-stone-500 transition-colors hover:border-black hover:bg-transparent"
        >
          <UploadIcon className="mx-auto mb-2 h-6 w-6 text-wine-500 transition-transform group-hover:-translate-y-0.5" />
          기준(인스피레이션) 이미지 업로드
        </button>
      )}
      <input ref={baseInputRef} type="file" accept="image/*" onChange={handleBaseFileChange} className="hidden" />

      {baseImage && (
        <p className="text-xs leading-relaxed text-stone-400">
          이미지를 클릭해서 바꾸고 싶은 지점에 코멘트 핀을 남겨보세요. (예: 얼굴 위치를 클릭 → &quot;이 얼굴로 바꿔줘&quot; + 사진 첨부)
        </p>
      )}

      {activePin && (
        <div className="rounded-sm border border-wine-200 bg-wine-50/40 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-xs font-semibold tracking-wide text-wine-700">
              핀 #{pins.findIndex((p) => p.id === activePin.id) + 1} 코멘트
            </span>
            <button
              type="button"
              onClick={() => removePin(activePin.id)}
              className="text-xs text-stone-400 hover:text-wine-700"
            >
              삭제
            </button>
          </div>
          <textarea
            value={activePin.comment}
            onChange={(e) => updatePin(activePin.id, { comment: e.target.value })}
            placeholder="예: 이 얼굴로 바꿔줘 / 이 드레스로 바꿔줘 / 배경을 좀 더 밝게 해줘"
            rows={2}
            className="mb-3 w-full resize-none rounded-sm border border-black/10 bg-white p-2.5 text-sm text-stone-800 outline-none focus:border-wine-400"
          />
          <div className="flex items-center gap-3">
            {activePin.referenceImageBase64 ? (
              <div className="relative">
                <img
                  src={activePin.referenceImageBase64}
                  alt="핀 참고 이미지"
                  className="h-14 w-14 rounded-sm border border-black/10 object-cover"
                />
                <button
                  type="button"
                  onClick={() => updatePin(activePin.id, { referenceImageBase64: undefined })}
                  className="absolute -right-1.5 -top-1.5 rounded-full bg-black p-1 text-white hover:bg-wine-800"
                  aria-label="참고 이미지 삭제"
                >
                  <XIcon className="h-2.5 w-2.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => pinImageInputRef.current?.click()}
                className="rounded-sm border border-wine-300 px-3 py-2 text-xs font-medium text-wine-700 hover:border-black hover:text-black"
              >
                참고 이미지 첨부
              </button>
            )}
            <input
              ref={pinImageInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handlePinImageChange(activePin.id, e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => setActivePinId(null)}
              className="ml-auto text-xs font-medium text-stone-500 hover:text-black"
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {pins.length > 0 && (
        <ul className="space-y-2">
          {pins.map((pin, i) => (
            <li
              key={pin.id}
              onClick={() => setActivePinId(pin.id)}
              className={`flex cursor-pointer items-center gap-3 rounded-sm border p-3 text-sm transition-colors ${
                pin.id === activePinId ? 'border-wine-400 bg-wine-50/40' : 'border-black/10 bg-white hover:border-wine-200'
              }`}
            >
              <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-black text-[10px] font-bold text-white">
                {i + 1}
              </span>
              {pin.referenceImageBase64 && (
                <img src={pin.referenceImageBase64} alt="" className="h-8 w-8 flex-shrink-0 rounded-sm object-cover" />
              )}
              <span className="flex-1 truncate text-stone-600">{pin.comment || '(코멘트를 입력해주세요)'}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removePin(pin.id);
                }}
                className="flex-shrink-0 text-stone-300 hover:text-wine-700"
                aria-label="핀 삭제"
              >
                <XIcon className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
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

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}
