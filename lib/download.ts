export function downloadBase64Image(base64: string, filename = 'wedding-photo.png') {
  const a = document.createElement('a');
  a.href = `data:image/png;base64,${base64}`;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
