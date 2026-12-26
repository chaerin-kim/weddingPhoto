import type { MakeupStyle, PortraitExpression, RetouchLevel, StudioAspectRatio } from '@/types/wedding';

export const PORTRAIT_RATIOS: StudioAspectRatio[] = ['2:3', '3:4', '4:5', '1:1', '5:4', '4:3', '3:2', '16:9', '9:16'];
export const PORTRAIT_PROMPT_LIMIT = 400;

export const PORTRAIT_EXPRESSIONS: Record<PortraitExpression, { label: string; instruction: string }> = {
  keep: { label: '기본 표정', instruction: 'Follow the reference expression as the default. Preserve it unless the custom request explicitly asks for a change.' },
  'soft-smile': { label: '은은한 미소', instruction: 'Create a slight closed-mouth smile with relaxed cheeks and eyes. Lift the corners of the mouth subtly and do not show teeth.' },
  'bright-smile': { label: '밝은 미소', instruction: 'Create a warm, natural smile with gently lifted cheeks and a little of the upper teeth visible. Keep the smile proportionate to the face and the eyes relaxed.' },
};

export const MAKEUP_STYLES: Record<MakeupStyle, { label: string; description: string; instruction: string }> = {
  none: { label: '유지', description: '사진 속 메이크업을 유지해요.', instruction: 'Preserve the subject’s existing makeup or bare-face appearance.' },
  natural: { label: '내추럴', description: '은은한 피부 표현과 차분한 립.', instruction: 'Apply subtle bridal makeup with sheer base, softly defined brows, neutral eyeshadow and a muted lip.' },
  rose: { label: '로즈', description: '부드러운 장밋빛 볼과 립.', instruction: 'Use muted rosy blush and a matching rose lip with soft, neutral eye makeup.' },
  defined: { label: '클래식', description: '또렷한 속눈썹과 차분한 음영.', instruction: 'Use polished bridal makeup with defined lashes, soft brown eye shading and a balanced lip.' },
};

export const RETOUCH_LEVELS: Record<RetouchLevel, { label: string; instruction: string }> = {
  none: { label: '없음', instruction: 'Do not retouch the skin. Keep natural pores, lines and complexion.' },
  light: { label: '가볍게', instruction: 'Gently even temporary redness and patchy tone. Keep visible pores, lines and distinguishing marks.' },
  polished: { label: '화보 보정', instruction: 'Refine uneven tone, temporary blemishes and distracting shine with natural studio retouch. Retain skin texture, original skin tone and identifying marks.' },
};

export function closestPortraitRatio(width: number, height: number): StudioAspectRatio {
  const target = width / height;
  return PORTRAIT_RATIOS.reduce((closest, current) => {
    const distance = (ratio: StudioAspectRatio) => {
      const [w, h] = ratio.split(':').map(Number);
      return Math.abs(Math.log(target / (w / h)));
    };
    return distance(current) < distance(closest) ? current : closest;
  });
}
