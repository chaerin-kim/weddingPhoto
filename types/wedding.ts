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
  pins: AnnotationPin[];
  userPrompt?: string;
  blendMode?: BlendMode;
};

export type GenerateRequestBody = GenerateWeddingRequest | GeneratePinRequest;

export type GenerateWeddingResponse = {
  success: boolean;
  imageBase64?: string;
  imageMimeType?: string;
  error?: string;
};
