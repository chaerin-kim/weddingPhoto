export function buildWeddingPrompt(params: {
  dressPrompt?: string;
  userPrompt?: string;
  hasReferenceImage?: boolean;
}) {
  const parts = [
    'A luxury Korean wedding studio portrait, photorealistic DSLR photo, elegant bridal editorial style.',
    'Natural facial proportions, realistic skin texture with soft flawless retouching, refined makeup, premium studio lighting.',
    'The final image must look like a real high-end wedding photo, not an AI illustration.',
  ];

  if (params.dressPrompt) {
    parts.push(`Wedding dress style: ${params.dressPrompt}.`);
  }

  if (params.hasReferenceImage) {
    parts.push('Use the uploaded reference image only as inspiration for composition, mood, lighting, and overall wedding photo direction.');
  }

  if (params.userPrompt) {
    parts.push(`Additional direction from the user: ${params.userPrompt}.`);
  }

  parts.push('Avoid deformed anatomy, distorted hands, extra fingers, uncanny face, fake-looking skin, cartoon style, and low-quality AI artifacts.');

  return parts.join(' ');
}
