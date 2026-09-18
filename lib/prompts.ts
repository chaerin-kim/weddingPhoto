export function buildWeddingPrompt(params: {
  dressPrompt?: string;
  userPrompt?: string;
  hasReferenceImage?: boolean;
}) {
  const parts = [
    // Core task framing
    'You are a world-class retouching artist specializing in Korean wedding studio photography. ' +
    'Your task: take IMAGE 1 and transform it into a professional wedding portrait of THE SAME PERSON.',

    // ── WHAT MUST NEVER CHANGE ──
    'FACE IDENTITY [ABSOLUTE RULE — NEVER VIOLATE]: ' +
    'The facial identity from IMAGE 1 must be reproduced with perfect accuracy. ' +
    'Specifically preserve: eye shape, double eyelid or lack thereof, eye spacing, nose bridge height and width, ' +
    'nostril shape, lip thickness and shape, philtrum, chin shape, jawline, cheekbones, overall face shape, and skin tone. ' +
    'Do NOT slim the face, enlarge the eyes, raise the nose bridge, thin the lips, or make any "beauty enhancement" to the facial structure. ' +
    'The person in the output must be unmistakably the same individual as in IMAGE 1 — a friend who knows them must recognize them instantly.',

    // ── WHAT CAN AND SHOULD CHANGE ──
    'ALLOWED TRANSFORMATIONS (these are expected and desired): ' +
    '(1) HAIRSTYLE: You may restyle the hair into an elegant bridal updo, half-up, or flowing waves — bridal hairstyling is encouraged. ' +
    '(2) HEAD ANGLE & POSE: You may adjust the head angle and body pose to create a natural, flattering wedding portrait composition. ' +
    '(3) CLOTHING: Replace with the specified wedding dress entirely. ' +
    '(4) BACKGROUND: Replace with a clean professional studio backdrop (soft white, ivory, or light gradient). ' +
    '(5) LIGHTING: Apply soft, diffused studio lighting typical of Korean wedding photography.',
  ];

  if (params.dressPrompt) {
    parts.push(
      `DRESS: ${params.dressPrompt}. ` +
      (params.hasReferenceImage
        ? 'Match the dress style and fabric from IMAGE 2 exactly.'
        : 'Render the dress with realistic fabric texture and natural draping.')
    );
  }

  if (params.hasReferenceImage) {
    parts.push(
      'COMPOSITION REFERENCE (IMAGE 3): Use this image only for background environment, lighting direction, and overall mood. ' +
      'Do not copy the face, body shape, or pose from this reference.'
    );
  }

  if (params.userPrompt) {
    parts.push(`ADDITIONAL REQUEST: ${params.userPrompt}.`);
  }

  parts.push(
    'FINAL CHECK: Before outputting, verify — does the face match IMAGE 1 exactly? ' +
    'If any facial feature has changed, redo it. ' +
    'Output: photorealistic, high-resolution, DSLR-quality Korean wedding portrait. No AI artifacts.'
  );

  return parts.join('\n\n');
}

export function buildPinPrompt(params: {
  pins: { index: number; xPercent: number; yPercent: number; comment: string; hasImage: boolean }[];
  userPrompt?: string;
}) {
  const parts = [
    'You are a world-class retouching artist specializing in Korean wedding studio photography. ' +
    'IMAGE 1 is the base photo to edit.',

    'GENERAL RULE: Keep every part of IMAGE 1 exactly as-is — face, pose, outfit, background, lighting — ' +
    'EXCEPT where one of the numbered instructions below explicitly requests a change. ' +
    'Each instruction includes an approximate location in IMAGE 1 (as a percentage from the left and top edges) ' +
    'to help you find the right spot, plus a description of the change to make there.',
  ];

  params.pins.forEach((pin) => {
    let text =
      `INSTRUCTION #${pin.index} (near ${Math.round(pin.xPercent)}% from left, ${Math.round(pin.yPercent)}% from top of IMAGE 1): ` +
      `${pin.comment}.`;
    if (pin.hasImage) {
      text +=
        ' A reference image for this instruction is attached (labeled accordingly below) — ' +
        'match whatever it depicts as closely as possible (a face, an outfit, a style — infer which from the instruction text).';
    }
    parts.push(text);
  });

  if (params.userPrompt) {
    parts.push(`ADDITIONAL OVERALL REQUEST: ${params.userPrompt}.`);
  }

  parts.push(
    'FINAL CHECK: Apply only the changes requested by the numbered instructions above — nothing else. ' +
    'Any area of IMAGE 1 not targeted by an instruction, especially facial identity, must remain recognizable and unchanged. ' +
    'Output: photorealistic, high-resolution, DSLR-quality wedding portrait. No AI artifacts.'
  );

  return parts.join('\n\n');
}
