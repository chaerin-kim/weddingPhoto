import { NextRequest, NextResponse } from 'next/server';
import { openai } from '@/lib/openai';
import { buildWeddingPrompt } from '@/lib/prompts';
import { DRESS_PRESETS } from '@/lib/constants';
import { GenerateWeddingRequest, GenerateWeddingResponse } from '@/types/wedding';

export async function POST(request: NextRequest) {
  try {
    const body: GenerateWeddingRequest = await request.json();

    // Validation
    if (!body.faceImageBase64) {
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '얼굴 사진을 먼저 업로드해주세요.' },
        { status: 400 }
      );
    }

    if (body.dressMode === 'upload' && !body.dressImageBase64) {
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '드레스 업로드 모드에서는 드레스 이미지를 넣어야 해요.' },
        { status: 400 }
      );
    }

    if (body.dressMode === 'preset' && !body.dressPresetId) {
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '드레스를 선택해주세요.' },
        { status: 400 }
      );
    }

    // Get dress prompt
    let dressPrompt = '';
    if (body.dressMode === 'preset' && body.dressPresetId) {
      const preset = DRESS_PRESETS.find((d) => d.id === body.dressPresetId);
      if (preset) {
        dressPrompt = preset.prompt;
      }
    } else if (body.dressMode === 'upload') {
      dressPrompt = 'wedding dress from uploaded image';
    }

    // Build final prompt
    const finalPrompt = buildWeddingPrompt({
      dressPrompt,
      userPrompt: body.userPrompt,
      hasReferenceImage: !!body.referenceImageBase64,
    });

    console.log('Generated prompt:', finalPrompt);

    // Call OpenAI API
    // Note: Using DALL-E 3 for image generation
    const response = await openai.images.generate({
      model: 'dall-e-3',
      prompt: finalPrompt,
      n: 1,
      size: '1024x1024',
      quality: 'hd',
      response_format: 'b64_json',
    });

    const imageBase64 = response.data[0]?.b64_json;

    if (!imageBase64) {
      return NextResponse.json<GenerateWeddingResponse>(
        { success: false, error: '이미지 생성에 실패했습니다.' },
        { status: 500 }
      );
    }

    return NextResponse.json<GenerateWeddingResponse>({
      success: true,
      imageBase64,
    });
  } catch (error: any) {
    console.error('Generation error:', error);

    let errorMessage = '이미지 생성 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.';

    if (error?.status === 401) {
      errorMessage = 'OpenAI API 키가 유효하지 않습니다.';
    } else if (error?.status === 429) {
      errorMessage = 'API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.';
    } else if (error?.message) {
      errorMessage = `오류: ${error.message}`;
    }

    return NextResponse.json<GenerateWeddingResponse>(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
