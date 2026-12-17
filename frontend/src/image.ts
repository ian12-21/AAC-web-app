import type { ImageInput } from '@shared/api';

// Smanji fotografiju (npr. 5 MB s mobitela → oko 50 KB) i pripremi je za API
export async function resizeImage(file: File, maxSize = 400): Promise<ImageInput> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('Ova slika se ne može otvoriti. Odaberite fotografiju u formatu JPG ili PNG.');
  }
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Preglednik ne podržava obradu slika');
  context.fillStyle = '#ffffff'; // prozirni PNG bi u JPG-u inače dobio crnu pozadinu
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  return { type: 'upload', base64: dataUrl.split(',')[1] ?? '', contentType: 'image/jpeg' };
}

// Za pregled odabrane slike prije spremanja
export const imagePreviewUrl = (image: ImageInput): string | null =>
  image.type === 'upload' ? `data:${image.contentType};base64,${image.base64}` : null;

// Datoteka (npr. snimka) → base64 za API, bez "data:...;base64," prefiksa
export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const CHUNK = 0x8000; // u dijelovima, inače String.fromCharCode pukne na većim datotekama
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}
