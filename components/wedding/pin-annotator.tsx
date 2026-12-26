'use client';

import { ChangeEvent, PointerEvent, MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AnnotationPin } from '@/types/wedding';
import {
  Point,
  PixelData,
  floodFillMask,
  growMask,
  invertMask,
  loadPixelData,
  snapToEdge,
} from '@/lib/selection';

interface PinAnnotatorProps {
  baseImage: string | null;
  onBaseImageChange: (base64: string) => void;
  onBaseImageRemove: () => void;
  pins: AnnotationPin[];
  onPinsChange: (pins: AnnotationPin[]) => void;
  demo?: boolean;
}

type Tool = 'pin' | 'lasso' | 'wand' | 'brush';
type SelectMode = 'add' | 'subtract';

const MASK_MAX_SIDE = 768;
const ADD_TINT = 'rgba(159, 18, 57, 0.45)';
const SUBTRACT_TINT = 'rgba(24, 24, 27, 0.35)';
const TOOLS: { id: Tool; label: string }[] = [
  { id: 'lasso', label: '자석 올가미' },
  { id: 'wand', label: '마술봉' },
  { id: 'brush', label: '브러시' },
  { id: 'pin', label: '핀 찍기' },
];

const HINTS: Record<Tool, string> = {
  lasso:
    '바꾸고 싶은 부분의 테두리를 따라 드래그하세요. 선이 가장자리에 자동으로 붙고, 손을 떼면 닫힌 안쪽이 선택돼요.',
  wand: '바꾸고 싶은 부분을 클릭하면 비슷한 색으로 이어진 영역이 자동으로 선택돼요. 허용치로 범위를 조절하세요.',
  brush: '바꾸고 싶은 부분을 칠해보세요.',
  pin: '이미지를 클릭해 바꾸고 싶은 지점에 핀을 남겨보세요. (예: 얼굴 위치를 클릭 → "이 얼굴로 바꿔줘" + 사진 첨부)',
};

function maskOverlayStyle(maskDataUrl: string, active: boolean) {
  const url = `url("${maskDataUrl}")`;
  return {
    backgroundColor: active ? 'rgba(159, 18, 57, 0.5)' : 'rgba(24, 24, 27, 0.4)',
    WebkitMaskImage: url,
    maskImage: url,
    WebkitMaskSize: '100% 100%',
    maskSize: '100% 100%',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  } as const;
}

export function PinAnnotator({
  baseImage,
  onBaseImageChange,
  onBaseImageRemove,
  pins,
  onPinsChange,
  demo = false,
}: PinAnnotatorProps) {
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>(demo ? 'brush' : 'lasso');
  const [selectMode, setSelectMode] = useState<SelectMode>('add');
  const [brushPct, setBrushPct] = useState(6);
  const [wandTolerance, setWandTolerance] = useState(32);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [paintingId, setPaintingId] = useState<string | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);

  const baseInputRef = useRef<HTMLInputElement>(null);
  const pinImageInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const workRef = useRef<{ canvas: HTMLCanvasElement | null; ownerId: string | null; loaded: boolean }>({
    canvas: null,
    ownerId: null,
    loaded: true,
  });
  const pixelsRef = useRef<PixelData | null>(null);
  const lastRawRef = useRef<Point | null>(null);
  const lassoPointsRef = useRef<Point[]>([]);
  const subtractRef = useRef(false);

  const maskSize = useMemo(() => {
    if (!naturalSize) return null;
    const scale = Math.min(1, MASK_MAX_SIDE / Math.max(naturalSize.w, naturalSize.h));
    return { w: Math.round(naturalSize.w * scale), h: Math.round(naturalSize.h * scale) };
  }, [naturalSize]);

  const ensureWorkCanvas = () => {
    if (!maskSize) return null;
    const work = workRef.current;
    if (!work.canvas || work.canvas.width !== maskSize.w || work.canvas.height !== maskSize.h) {
      const canvas = document.createElement('canvas');
      canvas.width = maskSize.w;
      canvas.height = maskSize.h;
      work.canvas = canvas;
      work.ownerId = null;
      work.loaded = true;
    }
    return work.canvas;
  };

  // Pixel data (colors + edge map) for the magic wand and magnetic snapping.
  useEffect(() => {
    pixelsRef.current = null;
    if (!baseImage || !maskSize) return;
    let cancelled = false;
    loadPixelData(baseImage, maskSize.w, maskSize.h)
      .then((pixels) => {
        if (!cancelled) pixelsRef.current = pixels;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseImage, maskSize?.w, maskSize?.h]);

  // Load the active region's mask into the working canvas so further edits extend it.
  useEffect(() => {
    const canvas = ensureWorkCanvas();
    if (!canvas) return;
    const work = workRef.current;
    if (activePinId !== null && work.ownerId === activePinId) return;

    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    work.ownerId = activePinId;

    const pin = pins.find((p) => p.id === activePinId);
    work.loaded = !pin?.maskDataUrl;
    if (pin?.maskDataUrl) {
      const img = new Image();
      img.onload = () => {
        if (workRef.current.ownerId === activePinId) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          workRef.current.loaded = true;
        }
      };
      img.src = pin.maskDataUrl;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePinId, maskSize?.w, maskSize?.h]);

  const handleBaseFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onBaseImageChange(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCanvasClick = (e: MouseEvent<HTMLDivElement>) => {
    if (tool !== 'pin' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const yPercent = ((e.clientY - rect.top) / rect.height) * 100;
    const id = `pin-${Date.now()}`;
    onPinsChange([...pins, { id, xPercent, yPercent, comment: '' }]);
    setActivePinId(id);
  };

  const toMaskPoint = (e: PointerEvent<HTMLDivElement>): Point | null => {
    if (!canvasRef.current || !maskSize) return null;
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * maskSize.w,
      y: ((e.clientY - rect.top) / rect.height) * maskSize.h,
    };
  };

  const renderPreview = () => {
    const preview = previewRef.current;
    const work = workRef.current.canvas;
    if (!preview || !work) return;
    const ctx = preview.getContext('2d')!;
    ctx.clearRect(0, 0, preview.width, preview.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(work, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = ADD_TINT;
    ctx.fillRect(0, 0, preview.width, preview.height);
    ctx.globalCompositeOperation = 'source-over';
  };

  const tracePolygon = (ctx: CanvasRenderingContext2D, points: Point[]) => {
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
  };

  const renderLasso = () => {
    renderPreview();
    const preview = previewRef.current;
    const points = lassoPointsRef.current;
    if (!preview || points.length < 2) return;
    const ctx = preview.getContext('2d')!;
    ctx.save();
    tracePolygon(ctx, points);
    ctx.fillStyle = subtractRef.current ? SUBTRACT_TINT : ADD_TINT;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = Math.max(1.5, preview.width / 400);
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.restore();
  };

  const drawSegment = (from: Point, to: Point) => {
    const canvas = ensureWorkCanvas();
    if (!canvas || !maskSize) return;
    const ctx = canvas.getContext('2d')!;
    ctx.save();
    ctx.globalCompositeOperation = subtractRef.current ? 'destination-out' : 'source-over';
    ctx.strokeStyle = '#fff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = (brushPct / 100) * maskSize.w;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x + 0.01, to.y);
    ctx.stroke();
    ctx.restore();
    renderPreview();
  };

  // Snap to strong edges (magnetic lasso), interpolating so fast drags don't skip edges.
  const addLassoPoints = (to: Point) => {
    const points = lassoPointsRef.current;
    const from = lastRawRef.current ?? to;
    const pixels = pixelsRef.current;
    const radius = Math.max(4, Math.round((maskSize?.w ?? MASK_MAX_SIDE) * 0.012));
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 4));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const raw = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
      const p = snapEnabled && pixels ? snapToEdge(pixels, raw, radius) : raw;
      const last = points[points.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 2) points.push(p);
    }
    lastRawRef.current = to;
  };

  // Picks the region a new selection edit applies to: the active one, or a fresh one.
  const resolveTarget = (subtract: boolean): string | null => {
    const canvas = ensureWorkCanvas();
    if (!canvas) return null;
    let id = activePinId;
    if (!id) {
      if (subtract) return null;
      id = `pin-${Date.now()}`;
      canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
    }
    workRef.current.ownerId = id;
    return id;
  };

  const commitMask = (id: string) => {
    const work = workRef.current.canvas;
    if (!work) return;

    const { data } = work.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, work.width, work.height);
    let count = 0;
    let sumX = 0;
    let sumY = 0;
    for (let y = 0; y < work.height; y++) {
      for (let x = 0; x < work.width; x++) {
        if (data[(y * work.width + x) * 4 + 3] > 0) {
          count++;
          sumX += x;
          sumY += y;
        }
      }
    }
    const empty = count === 0;
    const xPercent = empty ? 0 : (sumX / count / work.width) * 100;
    const yPercent = empty ? 0 : (sumY / count / work.height) * 100;
    const maskDataUrl = empty ? undefined : work.toDataURL('image/png');

    const existing = pins.find((p) => p.id === id);
    if (!existing) {
      if (empty) {
        workRef.current.ownerId = null;
        return;
      }
      onPinsChange([...pins, { id, xPercent, yPercent, comment: '', maskDataUrl }]);
      setActivePinId(id);
      return;
    }
    onPinsChange(
      pins.map((p) =>
        p.id === id ? { ...p, maskDataUrl, ...(empty ? {} : { xPercent, yPercent }) } : p
      )
    );
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (tool === 'pin' || !maskSize) return;
    const point = toMaskPoint(e);
    if (!point) return;

    const subtract = selectMode === 'subtract' || e.altKey;
    const targetId = resolveTarget(subtract);
    if (!targetId) return;
    e.preventDefault();
    subtractRef.current = subtract;

    if (tool === 'wand') {
      const pixels = pixelsRef.current;
      const work = workRef.current.canvas;
      if (!pixels || !work) return;
      const tmp = document.createElement('canvas');
      tmp.width = work.width;
      tmp.height = work.height;
      tmp.getContext('2d')!.putImageData(floodFillMask(pixels, point, wandTolerance), 0, 0);

      const ctx = work.getContext('2d')!;
      ctx.save();
      ctx.globalCompositeOperation = subtract ? 'destination-out' : 'source-over';
      ctx.filter = 'blur(0.7px)';
      ctx.drawImage(tmp, 0, 0);
      ctx.restore();
      commitMask(targetId);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    lastRawRef.current = point;
    setPaintingId(targetId);
    if (tool === 'lasso') {
      lassoPointsRef.current = [];
      addLassoPoints(point);
      renderPreview();
    } else {
      drawSegment(point, point);
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (tool === 'brush' && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      setCursor({
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100,
      });
    }
    if (!paintingId || !lastRawRef.current) return;
    const point = toMaskPoint(e);
    if (!point) return;
    if (tool === 'lasso') {
      addLassoPoints(point);
      renderLasso();
    } else if (tool === 'brush') {
      drawSegment(lastRawRef.current, point);
      lastRawRef.current = point;
    }
  };

  const commitStroke = () => {
    if (!paintingId) return;
    const id = paintingId;
    const work = workRef.current.canvas;
    setPaintingId(null);
    lastRawRef.current = null;
    if (!work) return;

    if (tool === 'lasso') {
      const points = lassoPointsRef.current;
      lassoPointsRef.current = [];
      if (points.length >= 3) {
        const ctx = work.getContext('2d')!;
        ctx.save();
        ctx.globalCompositeOperation = subtractRef.current ? 'destination-out' : 'source-over';
        ctx.fillStyle = '#fff';
        tracePolygon(ctx, points);
        ctx.fill();
        ctx.restore();
      }
    }
    commitMask(id);
  };

  const applyMaskOp = (op: (canvas: HTMLCanvasElement) => void) => {
    const work = workRef.current;
    if (!activePinId || work.ownerId !== activePinId || !work.loaded || !work.canvas) return;
    op(work.canvas);
    commitMask(activePinId);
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
    e.target.value = '';
  };

  const activePin = pins.find((p) => p.id === activePinId) ?? null;
  const activeIndex = activePin ? pins.findIndex((p) => p.id === activePin.id) + 1 : 0;
  const kindLabel = (pin: AnnotationPin) => (pin.maskDataUrl ? '영역' : '핀');
  const stepPx = Math.max(2, Math.round((maskSize?.w ?? MASK_MAX_SIDE) * 0.012));

  const opButtonClass =
    'rounded-sm border border-wine-300 px-3 py-1.5 text-xs font-medium text-wine-700 transition-colors hover:border-black hover:text-black';

  return (
    <div className="space-y-4">
      {baseImage && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-sm border border-black/10 bg-white p-1">
              {TOOLS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTool(t.id)}
                  className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                    tool === t.id ? 'bg-black text-white' : 'text-stone-500 hover:text-black'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tool !== 'pin' && (
              <div className="flex rounded-sm border border-black/10 bg-white p-1">
                {(['add', 'subtract'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectMode(m)}
                    className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectMode === m ? 'bg-wine-700 text-white' : 'text-stone-500 hover:text-black'
                    }`}
                  >
                    {m === 'add' ? '추가' : '빼기'}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {tool === 'lasso' && (
              <label className="flex items-center gap-2 text-xs text-stone-500">
                <input
                  type="checkbox"
                  checked={snapEnabled}
                  onChange={(e) => setSnapEnabled(e.target.checked)}
                  className="accent-wine-700"
                />
                가장자리에 붙이기
              </label>
            )}
            {tool === 'wand' && (
              <label className="flex items-center gap-2 text-xs text-stone-500">
                허용치
                <input
                  type="range"
                  min={4}
                  max={100}
                  value={wandTolerance}
                  onChange={(e) => setWandTolerance(Number(e.target.value))}
                  className="w-28 accent-wine-700"
                />
                <span className="w-6 tabular-nums">{wandTolerance}</span>
              </label>
            )}
            {tool === 'brush' && (
              <label className="flex items-center gap-2 text-xs text-stone-500">
                크기
                <input
                  type="range"
                  min={2}
                  max={20}
                  value={brushPct}
                  onChange={(e) => setBrushPct(Number(e.target.value))}
                  className="w-24 accent-wine-700"
                />
              </label>
            )}

            {activePin && (
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {activePin.maskDataUrl && (
                  <>
                    <button type="button" className={opButtonClass} onClick={() => applyMaskOp(invertMask)}>
                      반전
                    </button>
                    <button type="button" className={opButtonClass} onClick={() => applyMaskOp((c) => growMask(c, stepPx))}>
                      확장
                    </button>
                    <button type="button" className={opButtonClass} onClick={() => applyMaskOp((c) => growMask(c, -stepPx))}>
                      축소
                    </button>
                  </>
                )}
                {tool !== 'pin' && (
                  <button type="button" className={opButtonClass} onClick={() => setActivePinId(null)}>
                    + 새 영역
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {baseImage ? (
        <div
          ref={canvasRef}
          onClick={handleCanvasClick}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={commitStroke}
          onPointerCancel={commitStroke}
          onPointerLeave={() => setCursor(null)}
          className={`relative w-full select-none overflow-hidden rounded-sm border border-black/10 ${
            tool === 'pin'
              ? 'cursor-crosshair'
              : tool === 'brush'
                ? 'cursor-none touch-none'
                : 'cursor-crosshair touch-none'
          }`}
        >
          <img
            src={baseImage}
            alt="기준 이미지"
            className="block w-full"
            draggable={false}
            onLoad={(e) =>
              setNaturalSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })
            }
          />

          {pins.map(
            (pin) =>
              pin.maskDataUrl &&
              paintingId !== pin.id && (
                <div
                  key={`mask-${pin.id}`}
                  className="pointer-events-none absolute inset-0"
                  style={maskOverlayStyle(pin.maskDataUrl, pin.id === activePinId)}
                />
              )
          )}

          {maskSize && (
            <canvas
              ref={previewRef}
              width={maskSize.w}
              height={maskSize.h}
              className={`pointer-events-none absolute inset-0 h-full w-full ${
                paintingId ? 'block' : 'hidden'
              }`}
            />
          )}

          {pins.map((pin, i) => (
            <button
              key={pin.id}
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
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

          {tool === 'brush' && cursor && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-white/10 ring-1 ring-black/40"
              style={{
                left: `${cursor.x}%`,
                top: `${cursor.y}%`,
                width: `${brushPct}%`,
                aspectRatio: '1 / 1',
              }}
            />
          )}

          {!demo && <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onBaseImageRemove();
              onPinsChange([]);
              setActivePinId(null);
              setNaturalSize(null);
            }}
            className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white hover:bg-wine-800"
            aria-label="기준 이미지 삭제"
          >
            <XIcon className="h-3.5 w-3.5" />
          </button>}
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
          {demo && tool === 'pin' ? '사진을 클릭하면 핀 주변에 색조를 적용할 수 있어요.' : HINTS[tool]}
          {tool !== 'pin' &&
            ' 이어서 선택하면 같은 영역에 추가되고, Alt 키를 누른 채 선택하면 빼기예요. 다른 영역은 "+ 새 영역"으로 시작하세요.'}
        </p>
      )}

      {activePin && !demo && (
        <div className="rounded-sm border border-wine-200 bg-wine-50/40 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-xs font-semibold tracking-wide text-wine-700">
              {kindLabel(activePin)} #{activeIndex} 코멘트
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
                  alt="참고 이미지"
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
              className={`flex cursor-pointer items-center gap-3 rounded-sm border p-3 text-sm transition-colors ${
                pin.id === activePinId ? 'border-wine-400 bg-wine-50/40' : 'border-black/10 bg-white hover:border-wine-200'
              }`}
            >
              <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-black text-[10px] font-bold text-white">
                {i + 1}
              </span>
              <span className="flex-shrink-0 rounded-sm bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-500">
                {kindLabel(pin)}
              </span>
              {pin.referenceImageBase64 && (
                <img src={pin.referenceImageBase64} alt="" className="h-8 w-8 flex-shrink-0 rounded-sm object-cover" />
              )}
              <button
                type="button"
                onClick={() => setActivePinId(pin.id)}
                className="min-w-0 flex-1 truncate text-left text-stone-700 focus-visible:outline-wine-700"
                aria-pressed={pin.id === activePinId}
              >
                {pin.comment || (demo ? `선택 ${i + 1}` : '(코멘트를 입력해주세요)')}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removePin(pin.id);
                }}
                className="flex-shrink-0 text-stone-300 hover:text-wine-700"
                aria-label="삭제"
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
