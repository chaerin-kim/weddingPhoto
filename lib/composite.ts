export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'));
    img.src = src;
  });
}

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export async function maskToBlackWhiteDataUrl(maskDataUrl: string): Promise<string> {
  const mask = await loadImage(maskDataUrl);
  const canvas = createCanvas(mask.naturalWidth, mask.naturalHeight);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(mask, 0, 0);
  return canvas.toDataURL('image/png');
}

// Shifts the base's color statistics toward the result's, measured on the area outside the masks
// (where both images show the same content). Like Photoshop's Match Color: keeps the base's detail
// but lets untouched areas pick up the new lighting/color grade the model applied.
function harmonizeBase(
  baseCtx: CanvasRenderingContext2D,
  resultCtx: CanvasRenderingContext2D,
  maskCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  strength: number
) {
  const baseImg = baseCtx.getImageData(0, 0, w, h);
  const result = resultCtx.getImageData(0, 0, w, h).data;
  const mask = maskCtx.getImageData(0, 0, w, h).data;
  const b = baseImg.data;

  const sumB = [0, 0, 0];
  const sumR = [0, 0, 0];
  const sqB = [0, 0, 0];
  const sqR = [0, 0, 0];
  let count = 0;
  for (let i = 0; i < w * h; i += 3) {
    if (mask[i * 4 + 3] > 12) continue;
    for (let c = 0; c < 3; c++) {
      const vb = b[i * 4 + c];
      const vr = result[i * 4 + c];
      sumB[c] += vb;
      sumR[c] += vr;
      sqB[c] += vb * vb;
      sqR[c] += vr * vr;
    }
    count++;
  }
  if (count < (w * h) / 3 / 100) return;

  const gain = [0, 0, 0];
  const meanB = [0, 0, 0];
  const meanR = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    meanB[c] = sumB[c] / count;
    meanR[c] = sumR[c] / count;
    const sdB = Math.sqrt(Math.max(1, sqB[c] / count - meanB[c] * meanB[c]));
    const sdR = Math.sqrt(Math.max(1, sqR[c] / count - meanR[c] * meanR[c]));
    gain[c] = Math.min(1.4, Math.max(0.7, sdR / sdB));
  }

  for (let i = 0; i < w * h; i++) {
    for (let c = 0; c < 3; c++) {
      const v = b[i * 4 + c];
      const matched = (v - meanB[c]) * gain[c] + meanR[c];
      b[i * 4 + c] = Math.max(0, Math.min(255, v + strength * (matched - v)));
    }
  }
  baseCtx.putImageData(baseImg, 0, 0);
}

export type CompositeOptions = {
  /** Match the untouched area's color/tone to the model output so it blends with the new content. */
  harmonize?: boolean;
  /** Edge softness as a fraction of image width. */
  feather?: number;
};

// Pastes the generated result over the base image only inside the masks, so nothing outside them can change
// (apart from the optional color match). Returns base64 PNG, or null when the result's aspect ratio differs
// from the base (masks can't be aligned).
export async function compositeWithMasks(
  baseSrc: string,
  resultSrc: string,
  maskSrcs: string[],
  options: CompositeOptions = {}
): Promise<string | null> {
  const { harmonize = false, feather = 0.004 } = options;
  const [base, result, ...masks] = await Promise.all([
    loadImage(baseSrc),
    loadImage(resultSrc),
    ...maskSrcs.map(loadImage),
  ]);

  const w = result.naturalWidth;
  const h = result.naturalHeight;
  const baseRatio = base.naturalWidth / base.naturalHeight;
  if (Math.abs(baseRatio / (w / h) - 1) > 0.03) return null;

  const maskCanvas = createCanvas(w, h);
  const maskCtx = maskCanvas.getContext('2d')!;
  maskCtx.filter = `blur(${Math.max(1, Math.round(w * feather))}px)`;
  masks.forEach((mask) => maskCtx.drawImage(mask, 0, 0, w, h));

  const layer = createCanvas(w, h);
  const layerCtx = layer.getContext('2d', { willReadFrequently: true })!;
  layerCtx.drawImage(result, 0, 0);

  const out = createCanvas(w, h);
  const outCtx = out.getContext('2d', { willReadFrequently: true })!;
  outCtx.drawImage(base, 0, 0, w, h);
  if (harmonize) harmonizeBase(outCtx, layerCtx, maskCtx, w, h, 0.85);

  layerCtx.globalCompositeOperation = 'destination-in';
  layerCtx.drawImage(maskCanvas, 0, 0);
  outCtx.drawImage(layer, 0, 0);

  return out.toDataURL('image/png').split(',')[1];
}
