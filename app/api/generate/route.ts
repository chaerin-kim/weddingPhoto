import { NextRequest, NextResponse } from 'next/server';
import { generateGeminiImage, GeminiApiError, type GeminiInput } from '@/lib/gemini';
import { buildPinPrompt, buildWeddingPrompt } from '@/lib/prompts';
import { DRESS_PRESETS } from '@/lib/constants';
import { GenerateRequestBody, GenerateWeddingResponse } from '@/types/wedding';
import fs from 'fs/promises';
import path from 'path';

// Helper to convert base64 to Gemini part
type ImageInput = Extract<GeminiInput, { type: 'image' }>;

function base64ToPart(base64Str: unknown): ImageInput | null {
  if (typeof base64Str !== 'string') return null;
  const match = base64Str.match(/^data:(image\/[\w.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match) return null;
  return {
    type: 'image',
    data: match[2],
    mime_type: match[1],
  };
}

// Helper to convert local image file to Gemini part
async function localImageToPart(url: string): Promise<ImageInput | null> {
  try {
    const filePath = path.join(process.cwd(), 'public', url);
    const data = await fs.readFile(filePath);
    const mimeType = url.endsWith('.png') ? 'image/png' : 'image/jpeg';
    return {
      type: 'image',
      data: data.toString('base64'),
      mime_type: mimeType,
    };
  } catch (error) {
    console.error(`Error loading local image ${url}:`, error);
    return null;
  }
}

async function generateResponse(parts: Array<string | ImageInput>) {
  const result = await generateGeminiImage(
    parts.map((part) => typeof part === 'string' ? { type: 'text', text: part } : part),
  );

  return NextResponse.json<GenerateWeddingResponse>({ success: true, ...result });
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateRequestBody = await request.json();

    if (body.mode === 'pin') {
      return await handlePinRequest(body);
    }

    return await handleSimpleRequest(body);
  } catch (error) {
    return errorResponse(error);
  }
}

async function handleSimpleRequest(
  body: Extract<GenerateRequestBody, { mode?: 'simple' }>
) {
  try {
    // Validation
    if (!body.faceImageBase64) {
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '얼굴 사진을 먼저 업로드해주세요.' },
        { status: 400 }
      );
    }

    // Build Gemini parts
    const promptParts: Array<string | ImageInput> = [];

    // 1. Face image — presented as the photo to EDIT, not just a reference
    const facePart = base64ToPart(body.faceImageBase64);
    if (!facePart) {
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '얼굴 사진을 읽을 수 없습니다.' },
        { status: 400 }
      );
    }
    promptParts.push(
      "IMAGE 1 (THE PHOTO TO EDIT): This is the source photo. " +
      "The person's face in this image must be preserved exactly as-is in the output. " +
      "Do not change any facial features whatsoever.",
      facePart,
    );

    // 2. Dress image — style reference only
    let dressPrompt = '';
    if (body.dressMode === 'preset' && body.dressPresetId) {
      const preset = DRESS_PRESETS.find((d) => d.id === body.dressPresetId);
      if (preset) {
        dressPrompt = preset.prompt;
        const dressPart = await localImageToPart(preset.imageUrl);
        if (dressPart) {
          promptParts.push(
            "IMAGE 2 (DRESS STYLE REFERENCE ONLY): Apply this wedding dress style to the person. " +
            "Use only the dress design — ignore the model's face and body in this image."
          );
          promptParts.push(dressPart);
        }
      }
    } else if (body.dressMode === 'upload' && body.dressImageBase64) {
      dressPrompt = 'wedding dress from uploaded image';
      const dressPart = base64ToPart(body.dressImageBase64);
      if (dressPart) {
        promptParts.push(
          "IMAGE 2 (DRESS STYLE REFERENCE ONLY): Apply this wedding dress style to the person. " +
          "Use only the dress design — ignore the model's face and body in this image."
        );
        promptParts.push(dressPart);
      }
    }

    // 3. Reference image — composition/lighting only
    if (body.referenceImageBase64) {
      const refPart = base64ToPart(body.referenceImageBase64);
      if (refPart) {
        promptParts.push(
          "IMAGE 3 (STYLE REFERENCE ONLY): Use this image for background, composition, and lighting style only. " +
          "Do not use the face or clothing from this image."
        );
        promptParts.push(refPart);
      }
    }

    // 4. Final instruction prompt
    const finalPrompt = buildWeddingPrompt({
      dressPrompt,
      userPrompt: body.userPrompt,
      hasReferenceImage: !!body.referenceImageBase64,
    });

    promptParts.push(finalPrompt);

    return await generateResponse(promptParts);
  } catch (error) {
    return errorResponse(error);
  }
}

async function handlePinRequest(body: Extract<GenerateRequestBody, { mode: 'pin' }>) {
  try {
    if (!body.baseImageBase64) {
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '기준 이미지를 먼저 업로드해주세요.' },
        { status: 400 }
      );
    }

    if (!body.pins || body.pins.length === 0) {
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '최소 1개 이상의 코멘트 핀을 남겨주세요.' },
        { status: 400 }
      );
    }

    const basePart = base64ToPart(body.baseImageBase64);
    if (!basePart) {
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '기준 이미지를 읽을 수 없습니다.' },
        { status: 400 }
      );
    }

    const promptParts: Array<string | ImageInput> = [
      'IMAGE 1 (BASE PHOTO TO EDIT):',
      basePart,
    ];

    const pinMeta: {
      index: number;
      xPercent: number;
      yPercent: number;
      comment: string;
      hasImage: boolean;
      hasMask: boolean;
    }[] = [];
    let imageCounter = 2;

    for (const [i, pin] of body.pins.entries()) {
      const index = i + 1;
      let hasImage = false;
      let hasMask = false;

      if (pin.maskImageBase64) {
        const maskPart = base64ToPart(pin.maskImageBase64);
        if (maskPart) {
          promptParts.push(
            `IMAGE ${imageCounter} (MASK FOR INSTRUCTION #${index} — white = region to edit, black = must stay unchanged):`
          );
          promptParts.push(maskPart);
          imageCounter += 1;
          hasMask = true;
        }
      }

      if (pin.referenceImageBase64) {
        const refPart = base64ToPart(pin.referenceImageBase64);
        if (refPart) {
          promptParts.push(`IMAGE ${imageCounter} (REFERENCE FOR INSTRUCTION #${index}):`);
          promptParts.push(refPart);
          imageCounter += 1;
          hasImage = true;
        }
      }

      pinMeta.push({
        index,
        xPercent: pin.xPercent,
        yPercent: pin.yPercent,
        comment: pin.comment,
        hasImage,
        hasMask,
      });
    }

    const finalPrompt = buildPinPrompt({
      pins: pinMeta,
      userPrompt: body.userPrompt,
      blendMode: body.blendMode ?? 'natural',
    });
    promptParts.push(finalPrompt);

    return await generateResponse(promptParts);
  } catch (error) {
    return errorResponse(error);
  }
}

function errorResponse(error: unknown) {
  let errorMessage = '이미지 생성 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.';
  let status = 500;

  if (error instanceof GeminiApiError) {
    status = error.status;
    if (status === 401 || status === 403 || /API.KEY.NOT.VALID|API_KEY_INVALID/i.test(error.message)) {
      errorMessage = 'Gemini API 키가 유효하지 않거나 권한이 없습니다. .env.local을 확인해주세요.';
    } else if (status === 429) {
      errorMessage = /limit:\s*0\b/i.test(error.message)
        ? '현재 Gemini 프로젝트에서 이 이미지 모델의 사용 한도가 0입니다. 이미지 생성이 활성화된 프로젝트의 API 키를 사용해주세요.'
        : 'Gemini API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.';
    } else {
      errorMessage = status === 503 && error.message.startsWith('GEMINI_API_KEY')
        ? error.message
        : 'Gemini에서 이미지를 생성하지 못했습니다. 잠시 후 다시 시도해주세요.';
    }
  } else if (error instanceof Error && error.name === 'TimeoutError') {
    status = 504;
    errorMessage = '이미지 생성 시간이 초과됐습니다. 다시 시도해주세요.';
  } else {
    console.error('Generation failed:', error instanceof Error ? error.name : 'UnknownError');
  }

  return NextResponse.json<GenerateWeddingResponse>(
    { success: false, error: errorMessage },
    { status }
  );
}
