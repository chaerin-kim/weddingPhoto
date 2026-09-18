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
};

export type GeneratePinRequest = {
  mode: 'pin';
  baseImageBase64: string;
  pins: AnnotationPin[];
  userPrompt?: string;
};

export type GenerateRequestBody = GenerateWeddingRequest | GeneratePinRequest;

export type GenerateWeddingResponse = {
  success: boolean;
  imageBase64?: string;
  imageMimeType?: string;
  error?: string;
};
