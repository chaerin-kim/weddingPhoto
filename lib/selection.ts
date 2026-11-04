export type Point = { x: number; y: number };

export type PixelData = {
  w: number;
  h: number;
  data: Uint8ClampedArray;
  /** Edge strength 0..1 per pixel (Sobel on a lightly blurred copy). */
  edges: Float32Array;
};

function sobel(data: Uint8ClampedArray, w: number, h: number): Float32Array {
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }
  const out = new Float32Array(w * h);
  let max = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -gray[i - w - 1] - 2 * gray[i - 1] - gray[i + w - 1] +
        gray[i - w + 1] + 2 * gray[i + 1] + gray[i + w + 1];
      const gy =
        -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] +
        gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
      const m = Math.hypot(gx, gy);
      out[i] = m;
      if (m > max) max = m;
    }
  }
  if (max > 0) {
    const norm = 1 / (max * 0.35);
    for (let i = 0; i < out.length; i++) out[i] = Math.min(1, out[i] * norm);
  }
  return out;
}

export function loadPixelData(src: string, w: number, h: number): Promise<PixelData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;

      ctx.clearRect(0, 0, w, h);
      ctx.filter = 'blur(1px)';
      ctx.drawImage(img, 0, 0, w, h);
      const blurred = ctx.getImageData(0, 0, w, h).data;

      resolve({ w, h, data, edges: sobel(blurred, w, h) });
    };
    img.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'));
    img.src = src;
  });
}

// Magnetic-lasso style snapping: pulls a point to the strongest nearby edge.
export function snapToEdge(pixels: PixelData, p: Point, radius: number): Point {
  const { w, h, edges } = pixels;
  const cx = Math.round(p.x);
  const cy = Math.round(p.y);
  let best: Point = p;
  let bestScore = 0.12;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const x = cx + dx;
      const y = cy + dy;
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
      const d = Math.hypot(dx, dy);
      if (d > radius) continue;
      const score = edges[y * w + x] * (1 - (0.5 * d) / radius);
      if (score > bestScore) {
        bestScore = score;
        best = { x, y };
      }
    }
  }
  return best;
}

// Magic wand: contiguous region of pixels similar in color to the clicked spot.
export function floodFillMask(pixels: PixelData, seed: Point, tolerance: number): ImageData {
  const { w, h, data } = pixels;
  const sx = Math.min(w - 1, Math.max(0, Math.round(seed.x)));
  const sy = Math.min(h - 1, Math.max(0, Math.round(seed.y)));

  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = sx + dx;
      const y = sy + dy;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const i = (y * w + x) * 4;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n++;
    }
  }
  r /= n;
  g /= n;
  b /= n;

  const out = new ImageData(w, h);
  const visited = new Uint8Array(w * h);
  const matches = (idx: number) => {
    const i = idx * 4;
    return (
      Math.abs(data[i] - r) <= tolerance &&
      Math.abs(data[i + 1] - g) <= tolerance &&
      Math.abs(data[i + 2] - b) <= tolerance
    );
  };

  const start = sy * w + sx;
  const stack = [start];
  visited[start] = 1;
  while (stack.length) {
    const idx = stack.pop()!;
    const o = idx * 4;
    out.data[o] = 255;
    out.data[o + 1] = 255;
    out.data[o + 2] = 255;
    out.data[o + 3] = 255;

    const x = idx % w;
    const y = (idx - x) / w;
    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x < w - 1 ? idx + 1 : -1,
      y > 0 ? idx - w : -1,
      y < h - 1 ? idx + w : -1,
    ];
    for (const nb of neighbors) {
      if (nb < 0 || visited[nb]) continue;
      visited[nb] = 1;
      if (matches(nb)) stack.push(nb);
    }
  }
  return out;
}

export function invertMask(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext('2d')!.drawImage(canvas, 0, 0);

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.drawImage(copy, 0, 0);
  ctx.restore();
}

// Expand (px > 0) or contract (px < 0) a mask by roughly |px| pixels via blur + threshold.
export function growMask(canvas: HTMLCanvasElement, px: number) {
  const { width, height } = canvas;
  const tmp = document.createElement('canvas');
  tmp.width = width;
  tmp.height = height;
  const tctx = tmp.getContext('2d', { willReadFrequently: true })!;
  tctx.filter = `blur(${Math.abs(px) / 2}px)`;
  tctx.drawImage(canvas, 0, 0);

  const img = tctx.getImageData(0, 0, width, height);
  const expand = px > 0;
  for (let i = 0; i < width * height; i++) {
    const a = img.data[i * 4 + 3];
    const on = expand ? a > 8 : a > 247;
    img.data[i * 4] = 255;
    img.data[i * 4 + 1] = 255;
    img.data[i * 4 + 2] = 255;
    img.data[i * 4 + 3] = on ? 255 : 0;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, width, height);
  ctx.putImageData(img, 0, 0);
}
