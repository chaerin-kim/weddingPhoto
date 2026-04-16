export type DressPreset = {
  id: string;
  name: string;
  imageUrl: string;
  prompt: string;
};

export type GenerateWeddingRequest = {
  faceImageBase64: string;
  dressMode: 'preset' | 'upload';
  dressPresetId?: string;
  dressImageBase64?: string;
  referenceImageBase64?: string;
  userPrompt?: string;
};

export type GenerateWeddingResponse = {
  success: boolean;
  imageBase64?: string;
  imageMimeType?: string;
  error?: string;
};
