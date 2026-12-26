import type { StudioAspectRatio } from '@/types/wedding';

type ImageReference = { data: string; mime_type: string };

type OpenAIImageResponse = {
  data?: { b64_json?: string }[];
  error?: { code?: string };
};

export class OpenAIImageError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'OpenAIImageError';
  }
}

function outputSize(aspectRatio?: StudioAspectRatio, sourceSize?: { width: number; height: number }) {
  if (sourceSize && Number.isSafeInteger(sourceSize.width) && Number.isSafeInteger(sourceSize.height)) {
    const { width, height } = sourceSize;
    const ratio = width / height;
    if (width > 0 && height > 0 && ratio >= 1 / 3 && ratio <= 3) {
      const scale = 1024 / Math.min(width, height);
      const snap = (length: number) => 16 * Math.round(length * scale / 16);
      return `${snap(width)}x${snap(height)}`;
    }
  }

  if (!aspectRatio) return 'auto';
  const [width, height] = aspectRatio.split(':').map(Number);
  const unit = 16 * Math.round(1024 / Math.min(width, height) / 16);
  return `${width * unit}x${height * unit}`;
}

function requestError(status: number, code?: string) {
  if (status === 401) return 'OpenAI API 키가 유효하지 않습니다. .env.local에 저장한 키를 확인해주세요.';
  if (status === 403 || code === 'model_not_found') return '이 OpenAI 프로젝트에서 이미지 모델을 사용할 수 없습니다. 모델 접근 권한과 조직 인증 상태를 확인해주세요.';
  if (code === 'insufficient_quota' || code === 'billing_hard_limit_reached') return 'OpenAI API 크레딧이나 결제 한도를 확인해주세요.';
  if (status === 429) return 'OpenAI 이미지 생성 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.';
  if (status === 400) return 'OpenAI에서 사진이나 편집 요청을 처리할 수 없었습니다. 다른 사진이나 설정으로 다시 시도해주세요.';
  return 'OpenAI에서 이미지를 생성하지 못했습니다. 잠시 후 다시 시도해주세요.';
}

export async function generateOpenAIImage(
  images: ImageReference[],
  prompt: string,
  aspectRatio?: StudioAspectRatio,
  sourceSize?: { width: number; height: number },
) {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new OpenAIImageError(503, '.env.local에 OPENAI_API_KEY를 설정해주세요.');

  const response = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-image-2.6-sunburst',
      images: images.map(({ data, mime_type }) => ({ image_url: `data:${mime_type};base64,${data}` })),
      prompt,
      size: outputSize(aspectRatio, sourceSize),
      quality: 'high',
      output_format: 'jpeg',
      store: false,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(180_000),
  });

  const result: OpenAIImageResponse | null = await response.json().catch(() => null);
  if (!response.ok) throw new OpenAIImageError(response.status, requestError(response.status, result?.error?.code));

  const imageBase64 = result?.data?.[0]?.b64_json;
  if (!imageBase64) throw new OpenAIImageError(502, 'OpenAI 응답에 생성된 이미지가 없습니다. 다시 시도해주세요.');
  return { imageBase64, imageMimeType: 'image/jpeg' };
}
