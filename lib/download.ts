export function downloadBase64Image(base64: string, mimeType: string) {
  const extension = mimeType === 'image/jpeg' ? 'jpg' : (mimeType.split('/')[1] || 'png');
  const a = document.createElement('a');
  a.href = `data:${mimeType};base64,${base64}`;
  a.download = `wedding-photo.${extension}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
