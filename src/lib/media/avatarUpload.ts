import { supabase } from '@/src/integrations/supabase/client.ts';

export interface CompressedAvatarResult {
  base64Payload: string;
  contentType: 'image/webp' | 'image/jpeg';
  previewDataUrl: string;
  bytes: number;
}

const MAX_DIMENSION = 512;

export async function compressProfileImageToWebP(file: File): Promise<CompressedAvatarResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Veuillez sélectionner un fichier image valide (JPG, PNG, WebP).');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Impossible de lire l’image sélectionnée.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Compression d’image non supportée sur ce navigateur.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/webp', 0.82);
    let contentType: 'image/webp' | 'image/jpeg' = 'image/webp';
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      contentType = 'image/jpeg';
    }

    const base64Payload = dataUrl.split(',')[1] || '';
    const bytes = Math.ceil((base64Payload.length * 3) / 4);
    if (bytes > 500_000) {
      dataUrl = canvas.toDataURL(contentType, 0.65);
    }

    const finalBase64 = dataUrl.split(',')[1] || '';
    const finalBytes = Math.ceil((finalBase64.length * 3) / 4);

    return {
      base64Payload: finalBase64,
      contentType,
      previewDataUrl: dataUrl,
      bytes: finalBytes,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function uploadAvatarToCloudflareR2(file: File): Promise<{
  url: string;
  bytes: number;
}> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    throw new Error('Session expirée. Veuillez vous reconnecter.');
  }

  const compressed = await compressProfileImageToWebP(file);

  const response = await fetch('/api/upload-avatar', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      fileBase64: compressed.base64Payload,
      contentType: compressed.contentType,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as { url?: string; error?: string; bytes?: number };
  if (!response.ok || !payload.url) {
    throw new Error(payload.error || 'Échec du téléversement vers Cloudflare R2.');
  }

  return {
    url: payload.url,
    bytes: payload.bytes || compressed.bytes,
  };
}
