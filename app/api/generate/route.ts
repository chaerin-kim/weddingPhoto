import { NextRequest, NextResponse } from 'next/server';
import { generateGeminiImage, GeminiApiError, type GeminiInput } from '@/lib/gemini';
import { generateOpenAIImage, OpenAIImageError } from '@/lib/openai-image';
import { buildPinPrompt, buildWeddingPrompt } from '@/lib/prompts';
import { DRESS_PRESETS } from '@/lib/constants';
import { MAKEUP_STYLES, PORTRAIT_EXPRESSIONS, PORTRAIT_PROMPT_LIMIT, PORTRAIT_RATIOS, RETOUCH_LEVELS } from '@/lib/portrait';
import { STUDIO_MOODS, WEDDING_SAMPLES } from '@/lib/wedding-samples';
import { GeneratePinRequest, GeneratePortraitRequest, GenerateRequestBody, GenerateWeddingResponse, StudioAspectRatio } from '@/types/wedding';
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

async function generateResponse(
  parts: Array<string | ImageInput>,
  aspectRatio?: StudioAspectRatio,
  sourceSize?: GeneratePinRequest['baseImageSize'],
) {
  const provider = process.env.IMAGE_PROVIDER || process.env.PORTRAIT_IMAGE_PROVIDER ||
    (process.env.OPENAI_API_KEY?.trim() ? 'openai' : 'gemini');

  if (provider === 'gemini') {
    const result = await generateGeminiImage(
      parts.map((part) => typeof part === 'string' ? { type: 'text', text: part } : part),
      aspectRatio,
    );
    return NextResponse.json<GenerateWeddingResponse>({ success: true, ...result });
  }

  if (provider !== 'openai') {
    return NextResponse.json<GenerateWeddingResponse>(
      { success: false, error: 'IMAGE_PROVIDER는 openai 또는 gemini로 설정해주세요.' },
      { status: 503 },
    );
  }

  const images = parts.filter((part) => typeof part !== 'string');
  if (images.some(({ mime_type }) => !['image/jpeg', 'image/png', 'image/webp'].includes(mime_type))) {
    return NextResponse.json<GenerateWeddingResponse>(
      { success: false, error: '기준 사진과 참고 사진을 JPG, PNG 또는 WebP로 올려주세요.' },
      { status: 400 },
    );
  }
  const prompt = parts.filter((part) => typeof part === 'string').join('\n\n');
  const result = await generateOpenAIImage(images, prompt, aspectRatio, sourceSize);
  return NextResponse.json<GenerateWeddingResponse>({ success: true, ...result });
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateRequestBody = await request.json();

    if (body.mode === 'pin') {
      return await handlePinRequest(body);
    }

    if (body.mode === 'studio' || body.mode === 'retouch') {
      return await handlePortraitRequest(body);
    }

    return await handleSimpleRequest(body);
  } catch (error) {
    return errorResponse(error);
  }
}

async function handlePortraitRequest(body: GeneratePortraitRequest) {
  const invalid = (error: string) => NextResponse.json<GenerateWeddingResponse>(
    { success: false, error },
    { status: 400 },
  );

  const face = base64ToPart(body.faceImageBase64);
  if (!face) return invalid('본인 사진을 올려주세요.');
  if (!Object.hasOwn(MAKEUP_STYLES, body.makeup) || !Object.hasOwn(RETOUCH_LEVELS, body.retouch)) {
    return invalid('메이크업과 보정 강도를 다시 선택해주세요.');
  }
  if (!PORTRAIT_RATIOS.includes(body.aspectRatio)) return invalid('사진의 비율을 확인할 수 없습니다.');
  const expression = body.expression ?? 'keep';
  if (!Object.hasOwn(PORTRAIT_EXPRESSIONS, expression)) return invalid('표정 옵션을 다시 선택해주세요.');
  if (body.editingPrompt !== undefined && (typeof body.editingPrompt !== 'string' || body.editingPrompt.length > PORTRAIT_PROMPT_LIMIT)) {
    return invalid(`추가 요청은 ${PORTRAIT_PROMPT_LIMIT}자 이내로 입력해주세요.`);
  }
  const editingPrompt = body.editingPrompt?.trim();
  const mood = body.mode === 'studio' ? STUDIO_MOODS.find(({ id }) => id === body.studioMoodId) : undefined;

  const parts: Array<string | ImageInput> = [];
  let isCouple = false;
  if (body.mode === 'studio' && body.studioMoodId !== undefined) {
    if (!mood || body.subjectCount !== mood.people || body.samplePresetId || body.sampleImageBase64) {
      return invalid('촬영 무드와 촬영 인원을 다시 확인해주세요.');
    }
    parts.push(
      `Create one original wedding photograph. Use this scene direction for the composition, lighting, wardrobe, and pose: ${mood.direction}`,
    );
    isCouple = mood.people === 2;
    if (isCouple) {
      const partner = base64ToPart(body.partnerFaceImageBase64);
      if (!partner) return invalid('오른쪽 인물의 얼굴 사진을 올려주세요.');
      parts.push(
        'IMAGE 1 — LEFT PERSON. Use this identity on the viewer’s left. Match this person’s facial features, complexion, and distinguishing marks.',
        face,
        'IMAGE 2 — RIGHT PERSON. Use this identity on the viewer’s right. Match this person’s facial features, complexion, and distinguishing marks.',
        partner,
        'Keep the two identities distinct and the left and right assignments fixed. Keep the couple the only people in the frame.',
      );
    } else {
      parts.push('IMAGE 1 — SUBJECT IDENTITY. Match this person’s facial features, complexion, and distinguishing marks. Include only this person in the photograph.', face);
      if (body.alternateFaceImageBase64) {
        const alternate = base64ToPart(body.alternateFaceImageBase64);
        if (!alternate) return invalid('추가 얼굴 사진을 읽을 수 없습니다.');
        parts.push('IMAGE 2 — SECOND ANGLE of the same subject. Use it for facial structure in the target angle.', alternate);
      }
    }
  } else if (body.mode === 'studio') {
    const preset = WEDDING_SAMPLES.find(({ id }) => id === body.samplePresetId);
    if (body.samplePresetId !== undefined && !preset) return invalid('선택한 웨딩 샘플을 다시 골라주세요.');
    const subjectCount = body.subjectCount ?? preset?.people ?? 1;
    if ((subjectCount !== 1 && subjectCount !== 2) || (preset && preset.people !== subjectCount)) {
      return invalid('선택한 샘플과 촬영 인원이 일치하지 않습니다.');
    }
    const sample = preset ? await localImageToPart(preset.imageUrl) : base64ToPart(body.sampleImageBase64);
    if (!sample) return invalid('웨딩 샘플 사진을 올려주세요.');
    isCouple = subjectCount === 2;
    if (isCouple) {
      const partner = base64ToPart(body.partnerFaceImageBase64);
      if (!partner) return invalid('오른쪽 인물의 얼굴 사진을 올려주세요.');
      parts.push(
        'IMAGE 1 — COUPLE WEDDING SAMPLE. Use this photo for the scene, framing, camera angle, lighting, wardrobe and two-person pose. Match each position as seen by the viewer, using the people below. The sample faces are excluded.',
        sample,
        'IMAGE 2 — LEFT PERSON. Use this person’s identity on the viewer’s left in IMAGE 1. Keep this person’s own facial features and complexion.',
        face,
        'IMAGE 3 — RIGHT PERSON. Use this person’s identity on the viewer’s right in IMAGE 1. Keep this person’s own facial features and complexion.',
        partner,
        'Include exactly these two people. Keep their identities distinct, their assigned positions fixed, and their spacing and interactions consistent with the sample. Use the identity photos for faces and skin tone; use the sample for wardrobe and composition.',
      );
    } else {
      parts.push(
        'IMAGE 1 — WEDDING SAMPLE. Use this single-person photo as the composition guide. Closely match the camera angle, framing, subject placement, head angle, gaze, pose, dress silhouette and fabric, scene, lighting and color palette. The sample model supplies the pose and styling only.',
        sample,
        'IMAGE 2 — SUBJECT IDENTITY. This is the person who must appear in the wedding portrait. Use this person’s facial features, complexion and distinctive marks and adapt their appearance to the sample pose and light. Exclude the sample model’s identity and the identity photo’s backdrop, clothes and pose.',
        face,
      );
      if (body.alternateFaceImageBase64) {
        const alternate = base64ToPart(body.alternateFaceImageBase64);
        if (!alternate) return invalid('추가 얼굴 사진을 읽을 수 없습니다.');
        parts.push('IMAGE 3 — SECOND ANGLE of the person in IMAGE 2. Use it for facial structure in the target angle.', alternate);
      }
    }
  } else {
    parts.push(
      'IMAGE 1 — PORTRAIT TO RETOUCH. Edit this exact photo. Preserve the pose, framing, hairstyle, outfit, background and lighting. Limit changes to the requested expression, gaze, makeup and skin adjustments.',
      face,
    );
  }

  if (parts.reduce((size, part) => size + (typeof part === 'string' ? 0 : part.data.length), 0) > 18_000_000) {
    return invalid('사진 용량의 합이 너무 큽니다. 한 장을 줄여서 다시 올려주세요.');
  }
  if (parts.some((part) => typeof part !== 'string' && !['image/jpeg', 'image/png', 'image/webp'].includes(part.mime_type))) {
    return invalid('JPG, PNG, WebP 사진을 올려주세요.');
  }

  parts.push(
    isCouple
      ? `MAKEUP PRESET FOR THE LEFT PERSON ONLY: ${MAKEUP_STYLES[body.makeup].instruction} Preserve the right person’s existing makeup or bare-face appearance unless an explicit custom makeup request targets them.`
      : MAKEUP_STYLES[body.makeup].instruction,
    RETOUCH_LEVELS[body.retouch].instruction,
    ...(isCouple ? ['Apply the skin-retouch and expression settings individually to both subjects. Interpret left and right in custom requests from the viewer’s perspective.'] : []),
    `EXPRESSION: ${mood && expression === 'keep' ? 'Follow the expression in the scene direction. Where it is unspecified, use a relaxed expression.' : PORTRAIT_EXPRESSIONS[expression].instruction} Keep the head angle. Preserve the gaze unless the custom request explicitly changes it. Keep facial movement plausible and consistent with the reference subject.`,
  );
  if (isCouple || mood) {
    parts.push('Keep the impression of one real exposure: relaxed posture, individual expressions, subtle skin texture and asymmetry, natural highlights, cloth creases, believable hands, and soft grain. Keep retouching restrained and avoid glassy skin, over-whitened teeth, perfectly matching smiles, or a posed catalog look.');
  }
  if (editingPrompt) {
    parts.push(
      body.mode === 'studio'
        ? 'CUSTOM ART DIRECTION: Apply only explicit requested adjustments to expression, gaze, makeup or atmosphere. A requested expression takes precedence over the expression preset. Preserve identity and the pose and composition set by the scene direction or sample.'
        : 'CUSTOM ART DIRECTION: Apply only explicit requested adjustments to expression, gaze, makeup or skin. A requested expression takes precedence over the expression preset. Preserve all unrelated parts of the photo.',
      `Custom request: ${JSON.stringify(editingPrompt)}`,
    );
  }
  parts.push(
    'Preserve each subject’s facial geometry and identity, including jawline, face width, eyes, nose, mouth, age and skin tone. Do not reshape a face or body, enlarge eyes, bleach skin or erase identifying marks.',
    body.mode === 'studio'
      ? 'Render one photorealistic photograph with coherent lighting and realistic fabric, skin texture and hands.'
      : 'Return one photorealistic image with changes confined to the requested facial expression, gaze, makeup and skin retouch.',
  );

  return generateResponse(parts, mood?.aspectRatio ?? body.aspectRatio);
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

    return await generateResponse(promptParts, '2:3');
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

    const pins = Array.isArray(body.pins) ? body.pins : [];
    const userPrompt = typeof body.userPrompt === 'string' ? body.userPrompt.trim() : '';
    if (pins.length === 0 && !userPrompt) {
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '코멘트 핀을 추가하거나 전체 사진에 적용할 요청을 입력해주세요.' },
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

    for (const [i, pin] of pins.entries()) {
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
      userPrompt,
      blendMode: body.blendMode ?? 'natural',
    });
    promptParts.push(finalPrompt);

    return await generateResponse(promptParts, undefined, body.baseImageSize);
  } catch (error) {
    return errorResponse(error);
  }
}

function errorResponse(error: unknown) {
  let errorMessage = '이미지 생성 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.';
  let status = 500;

  if (error instanceof OpenAIImageError) {
    status = error.status;
    errorMessage = error.message;
  } else if (error instanceof GeminiApiError) {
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
