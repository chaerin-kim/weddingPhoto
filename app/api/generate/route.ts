import { NextRequest, NextResponse } from 'next/server';
import { geminiImageModel } from '@/lib/gemini';
import { buildPinPrompt, buildWeddingPrompt } from '@/lib/prompts';
import { DRESS_PRESETS } from '@/lib/constants';
import { GenerateRequestBody, GenerateWeddingResponse } from '@/types/wedding';
import fs from 'fs/promises';
import path from 'path';

// Helper to convert base64 to Gemini part
function base64ToPart(base64Str: string) {
  const match = base64Str.match(/^data:(image\/\w+);base64,(.+)$/);
  if (!match) return null;
  return {
    inlineData: {
      data: match[2],
      mimeType: match[1],
    },
  };
}

// Helper to convert local image file to Gemini part
async function localImageToPart(url: string) {
  try {
    const filePath = path.join(process.cwd(), 'public', url);
    const data = await fs.readFile(filePath);
    const mimeType = url.endsWith('.png') ? 'image/png' : 'image/jpeg';
    return {
      inlineData: {
        data: data.toString('base64'),
        mimeType,
      },
    };
  } catch (error) {
    console.error(`Error loading local image ${url}:`, error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateRequestBody = await request.json();

    if (body.mode === 'pin') {
      return await handlePinRequest(body);
    }

    return await handleSimpleRequest(body);
  } catch (error: any) {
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
    const promptParts: any[] = [];

    // 1. Face image — presented as the photo to EDIT, not just a reference
    const facePart = base64ToPart(body.faceImageBase64);
    if (facePart) {
      promptParts.push(
        "IMAGE 1 (THE PHOTO TO EDIT): This is the source photo. " +
        "The person's face in this image must be preserved exactly as-is in the output. " +
        "Do not change any facial features whatsoever."
      );
      promptParts.push(facePart);
    }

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

    console.log('Gemini generation triggered...');

    // Call Gemini 3.1 Flash Image API
    const result = await geminiImageModel.generateContent(promptParts);
    const response = await result.response;
    
    // Check if response has candidate/data
    // Note: Gemini Image model returns the generated image in the first candidate
    // This part might vary slightly depending on the exact SDK version/API structure for Image generation
    // For Gemini 3.1 Flash Image, it usually returns an image part in the response message.
    
    const candidate = response.candidates?.[0];
    const imagePart = candidate?.content?.parts?.find(p => p.inlineData);
    
    const imageBase64 = imagePart?.inlineData?.data;
    const imageMimeType = imagePart?.inlineData?.mimeType || 'image/png';

    if (!imageBase64) {
      console.error('Gemini response missing image data:', JSON.stringify(response, null, 2));
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '이미지 생성에 실패했습니다. (Gemini 응답 오류)' },
        { status: 500 }
      );
    }

    return NextResponse.json<GenerateWeddingResponse>({
      success: true,
      imageBase64,
      imageMimeType,
    });
  } catch (error: any) {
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

    const promptParts: any[] = [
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

    console.log('Gemini pin-mode generation triggered...');

    const result = await geminiImageModel.generateContent(promptParts);
    const response = await result.response;

    const candidate = response.candidates?.[0];
    const imagePart = candidate?.content?.parts?.find((p) => p.inlineData);

    const imageBase64 = imagePart?.inlineData?.data;
    const imageMimeType = imagePart?.inlineData?.mimeType || 'image/png';

    if (!imageBase64) {
      console.error('Gemini response missing image data:', JSON.stringify(response, null, 2));
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '이미지 생성에 실패했습니다. (Gemini 응답 오류)' },
        { status: 500 }
      );
    }

    return NextResponse.json<GenerateWeddingResponse>({
      success: true,
      imageBase64,
      imageMimeType,
    });
  } catch (error: any) {
    return errorResponse(error);
  }
}

function errorResponse(error: any) {
  console.error('Generation error:', error);

  let errorMessage = '이미지 생성 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.';

  if (error?.status === 401 || error?.message?.includes('API_KEY_INVALID')) {
    errorMessage = 'Google API 키가 유효하지 않습니다.';
  } else if (error?.status === 429) {
    const detail = error?.errorDetails?.[0]?.reason || error?.message || '';
    errorMessage = `API 요청 한도 초과: ${detail || '잠시 후 다시 시도해주세요.'}`;
  } else if (error?.message) {
    errorMessage = `오류: ${error.message}`;
  }

  return NextResponse.json<GenerateWeddingResponse>(
    { success: false, error: errorMessage },
    { status: 500 }
  );
}
