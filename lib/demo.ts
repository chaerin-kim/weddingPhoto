import { loadImage, createCanvas } from './composite';
import type { AnnotationPin } from '@/types/wedding';

export const DEMO_PHOTO = '/dresses/dress-01.jpg';

export const DEMO_TONES = [
  { id: 'rose', label: '로즈', color: '#b45575', filter: 'sepia(0.2) saturate(1.35)', tint: 'rgba(178, 48, 93, 0.28)' },
  { id: 'gold', label: '골드', color: '#b68a4b', filter: 'sepia(0.45) saturate(1.3)', tint: 'rgba(170, 104, 23, 0.25)' },
  { id: 'mono', label: '흑백', color: '#565355', filter: 'grayscale(1) contrast(1.18)', tint: 'transparent' },
] as const;

export async function renderDemoPhoto(
  source: string,
  pins: AnnotationPin[],
  tone: (typeof DEMO_TONES)[number],
): Promise<string> {
  const image = await loadImage(source);
  const { naturalWidth: width, naturalHeight: height } = image;
  const selection = createCanvas(width, height);
  const selectionContext = selection.getContext('2d')!;

  const masks = await Promise.all(pins.map((pin) => pin.maskDataUrl ? loadImage(pin.maskDataUrl) : null));
  pins.forEach((pin, index) => {
    const mask = masks[index];
    if (mask) {
      selectionContext.drawImage(mask, 0, 0, width, height);
      return;
    }

    const x = width * pin.xPercent / 100;
    const y = height * pin.yPercent / 100;
    const radius = Math.min(width, height) * 0.28;
    const gradient = selectionContext.createRadialGradient(x, y, radius * 0.45, x, y, radius);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(1, 'transparent');
    selectionContext.fillStyle = gradient;
    selectionContext.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  });

  const tinted = createCanvas(width, height);
  const tintContext = tinted.getContext('2d')!;
  tintContext.filter = tone.filter;
  tintContext.drawImage(image, 0, 0);
  tintContext.filter = 'none';
  tintContext.fillStyle = tone.tint;
  tintContext.fillRect(0, 0, width, height);
  tintContext.globalCompositeOperation = 'destination-in';
  tintContext.drawImage(selection, 0, 0);

  const output = createCanvas(width, height);
  const outputContext = output.getContext('2d')!;
  outputContext.drawImage(image, 0, 0);
  outputContext.drawImage(tinted, 0, 0);
  return output.toDataURL('image/png').split(',')[1];
}
