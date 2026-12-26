import type { StudioAspectRatio } from '@/types/wedding';

export type GeminiInput =
  | { type: 'text'; text: string }
  | { type: 'image'; data: string; mime_type: string };

type GeminiImage = {
  data: string;
  mime_type?: string;
  mimeType?: string;
};

type GeminiInteraction = {
  output_image?: GeminiImage;
  steps?: Array<{
    content?: Array<GeminiImage & { type?: string }>;
  }>;
};

export class GeminiApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'GeminiApiError';
  }
}

export async function generateGeminiImage(input: GeminiInput[], aspectRatio?: StudioAspectRatio) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (!apiKey) {
    throw new GeminiApiError(
      'GEMINI_API_KEY가 설정되지 않았습니다. .env.local 파일을 확인해주세요.',
      503,
    );
  }

  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/interactions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-image',
        input,
        ...(aspectRatio && { response_format: { type: 'image', aspect_ratio: aspectRatio } }),
      }),
      signal: AbortSignal.timeout(120_000),
      cache: 'no-store',
    },
  );

  const responseBody = await response.text();
  let data: GeminiInteraction & { error?: { message?: string } } = {};

  try {
    data = JSON.parse(responseBody);
  } catch {
    // Use the HTTP status and fallback error below for a non-JSON response.
  }

  if (!response.ok) {
    throw new GeminiApiError(
      data.error?.message || `Gemini API 요청이 실패했습니다. (${response.status})`,
      response.status,
    );
  }

  const image =
    data.output_image ||
    data.steps
      ?.flatMap((step) => step.content || [])
      .find((content) => content.type === 'image' && content.data);

  if (!image?.data) {
    throw new GeminiApiError(
      '이미지가 없는 Gemini 응답을 받았습니다. 입력 이미지나 프롬프트를 바꾸어 다시 시도해주세요.',
      502,
    );
  }

  return {
    imageBase64: image.data,
    imageMimeType: image.mime_type || image.mimeType || 'image/png',
  };
}
