export type DressPreset = {
  id: string;
  name: string;
  imageUrl: string;
  prompt: string;
};

export type GenerateWeddingRequest = {
  mode?: 'simple';
  faceImageBase64: string;
  dressMode: 'preset' | 'upload';
  dressPresetId?: string;
  dressImageBase64?: string;
  referenceImageBase64?: string;
  userPrompt?: string;
};

export type AnnotationPin = {
  id: string;
  xPercent: number;
  yPercent: number;
  comment: string;
  referenceImageBase64?: string;
  /** Client-only: white-on-transparent PNG of the painted region, used for overlay and compositing. */
  maskDataUrl?: string;
  /** Sent to the server: white-on-black PNG of the painted region. */
  maskImageBase64?: string;
};

/** strict: keep everything outside the regions pixel-identical. natural: allow subtle relighting/color matching. none: use the model output as-is. */
export type BlendMode = 'strict' | 'natural' | 'none';

export type GeneratePinRequest = {
  mode: 'pin';
  baseImageBase64: string;
  baseImageSize?: { width: number; height: number };
  pins: AnnotationPin[];
  userPrompt?: string;
  blendMode?: BlendMode;
};

export type MakeupStyle = 'none' | 'natural' | 'rose' | 'defined';
export type RetouchLevel = 'none' | 'light' | 'polished';
export type PortraitExpression = 'keep' | 'soft-smile' | 'bright-smile';
export type PortraitSubjectCount = 1 | 2;

export type StudioAspectRatio = '2:3' | '3:4' | '4:5' | '1:1' | '5:4' | '4:3' | '3:2' | '16:9' | '9:16';

type PortraitOptions = {
  faceImageBase64: string;
  makeup: MakeupStyle;
  retouch: RetouchLevel;
  aspectRatio: StudioAspectRatio;
  expression?: PortraitExpression;
  editingPrompt?: string;
};

type StudioSample =
  | { samplePresetId: string; sampleImageBase64?: never; studioMoodId?: never }
  | { samplePresetId?: never; sampleImageBase64: string; studioMoodId?: never }
  | { samplePresetId?: never; sampleImageBase64?: never; studioMoodId: string };

export type GeneratePortraitRequest = PortraitOptions & (
  | ({
    mode: 'studio';
    subjectCount?: PortraitSubjectCount;
    alternateFaceImageBase64?: string;
    partnerFaceImageBase64?: string;
  } & StudioSample)
  | { mode: 'retouch' }
);

export type GenerateRequestBody = GenerateWeddingRequest | GeneratePinRequest | GeneratePortraitRequest;

export type GenerateWeddingResponse = {
  success: boolean;
  imageBase64?: string;
  imageMimeType?: string;
  error?: string;
};
