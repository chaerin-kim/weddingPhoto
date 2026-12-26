import { loadImage, createCanvas } from './composite';
import type { AnnotationPin } from '@/types/wedding';

export const DEMO_PHOTO = '/dresses/dress-01.jpg';

export const DEMO_TONES = [
  { id: 'rose', label: '더스티 로즈', color: '#ad7782', gains: [1.015, 0.76, 0.83] },
  { id: 'gold', label: '샴페인', color: '#b29565', gains: [1.02, 0.91, 0.70] },
  { id: 'slate', label: '슬레이트', color: '#707989', gains: [0.63, 0.69, 0.79] },
] as const;

export function createDemoDressSelection(): AnnotationPin {
  // This silhouette is traced against dress-01.jpg at its native 736 × 1104 size.
  const path = new Path2D(`
    M 298 260 C 309 240 323 245 349 255 C 359 260 364 264 375 260
    C 410 246 435 254 438 278 C 440 305 426 337 415 362
    C 412 371 417 385 422 399 C 437 423 447 458 446 486
    C 447 552 408 609 397 636 C 381 683 406 733 437 785
    C 459 822 483 843 501 880 C 512 903 524 924 551 940
    C 568 939 591 930 607 929 C 616 935 610 943 629 948
    C 637 956 647 948 651 954 C 659 964 659 986 654 997
    C 643 1011 626 1023 614 1033 C 602 1041 586 1039 575 1049
    C 550 1057 541 1066 523 1072 C 499 1078 472 1087 442 1090
    C 423 1089 411 1086 398 1090 C 372 1098 345 1099 319 1092
    C 299 1089 285 1080 274 1084 C 250 1081 232 1073 209 1061
    C 192 1057 182 1047 166 1044 C 145 1033 135 1018 134 991
    C 147 986 155 989 158 975 C 164 960 178 958 192 950
    C 207 944 214 929 223 921 C 243 872 265 809 281 746
    C 300 673 301 655 279 589 C 265 547 256 507 262 465
    C 267 432 279 405 294 380 C 301 370 299 353 300 333
    C 298 306 289 286 298 260 Z
  `);
  const canvas = createCanvas(736, 1104);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fill(path);
  return {
    id: 'demo-dress-mask',
    xPercent: 48,
    yPercent: 51,
    comment: '드레스 윤곽',
    maskDataUrl: canvas.toDataURL('image/png'),
  };
}

export async function renderDemoPhoto(
  source: string,
  maskUrls: string[],
  tone: (typeof DEMO_TONES)[number],
): Promise<string> {
  if (maskUrls.length === 0) throw new Error('색조를 적용할 영역을 선택해주세요.');

  const [image, ...masks] = await Promise.all([source, ...maskUrls].map(loadImage));
  const { naturalWidth: width, naturalHeight: height } = image;
  const selection = createCanvas(width, height);
  const selectionContext = selection.getContext('2d')!;
  masks.forEach((mask) => selectionContext.drawImage(mask, 0, 0, width, height));
  const maskPixels = selectionContext.getImageData(0, 0, width, height).data;

  const output = createCanvas(width, height);
  const outputContext = output.getContext('2d')!;
  outputContext.drawImage(image, 0, 0);
  const pixels = outputContext.getImageData(0, 0, width, height);
  const color = pixels.data;

  // Preserve the source luminance detail so folds, texture and specular highlights remain visible.
  for (let i = 0; i < color.length; i += 4) {
    const coverage = maskPixels[i + 3] / 255;
    if (coverage === 0) continue;

    const luminance = 0.2126 * color[i] + 0.7152 * color[i + 1] + 0.0722 * color[i + 2];
    const strength = coverage * (1 - 0.42 * (luminance / 255) ** 4);
    for (let channel = 0; channel < 3; channel++) {
      color[i + channel] += (luminance * tone.gains[channel] - color[i + channel]) * strength;
    }
  }

  outputContext.putImageData(pixels, 0, 0);
  return output.toDataURL('image/png').split(',')[1];
}
