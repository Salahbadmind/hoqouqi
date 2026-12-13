import crypto from 'node:crypto';

const ALLOWED_IMAGE_MIMES = new Set(['image/webp', 'image/jpeg', 'image/png']);
const MAX_AVATAR_BYTES = 512_000; // 500 KB max after browser WebP optimization

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function detectImageMagic(buf: Buffer, declaredMime: string): boolean {
  if (buf.length < 12) return false;
  if (declaredMime === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (declaredMime === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (declaredMime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  return false;
}

function cleanEnv(value: string | undefined): string {
  return (value || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function normalizeR2AccountId(raw: string): string {
  return cleanEnv(raw)
    .replace(/^https?:\/\//i, '')
    .replace(/\.r2\.cloudflarestorage\.com.*$/i, '')
    .replace(/\/+$/, '');
}

function normalizeR2PublicUrl(raw: string): string {
  const cleaned = cleanEnv(raw).replace(/\/+$/, '');
  if (!cleaned) return '';
  return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
}

export async function verifySupabaseUser(authHeader: string | undefined): Promise<{ id: string; email?: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  const supabaseUrl = cleanEnv(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL).replace(/\/+$/, '');
  const supabaseAnonKey = cleanEnv(process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY);
  if (!supabaseUrl || !supabaseAnonKey) {
    const missing = [
      !supabaseUrl ? 'VITE_SUPABASE_URL' : null,
      !supabaseAnonKey ? 'VITE_SUPABASE_ANON_KEY' : null,
    ].filter(Boolean);
    throw new Error(`SUPABASE_NOT_CONFIGURED: Variables manquantes (${missing.join(', ')})`);
  }

  const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) return null;
  const user = (await res.json()) as { id?: string; email?: string };
  if (!user || typeof user.id !== 'string') return null;
  return { id: user.id, email: user.email };
}

export async function uploadBufferToCloudflareR2(params: {
  userId: string;
  fileBase64: string;
  contentType: string;
}): Promise<{ url: string; key: string; bytes: number }> {
  const { userId, fileBase64, contentType } = params;

  if (!ALLOWED_IMAGE_MIMES.has(contentType)) {
    throw new Error('UNSUPPORTED_IMAGE_TYPE');
  }

  const accountId = normalizeR2AccountId(process.env.CLOUDFLARE_R2_ACCOUNT_ID || '');
  const accessKeyId = cleanEnv(process.env.CLOUDFLARE_R2_ACCESS_KEY_ID);
  const secretAccessKey = cleanEnv(process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY);
  const bucketName = cleanEnv(process.env.CLOUDFLARE_R2_BUCKET_NAME);
  const publicUrl = normalizeR2PublicUrl(process.env.CLOUDFLARE_R2_PUBLIC_URL || '');

  const missingR2 = [
    !accountId ? 'CLOUDFLARE_R2_ACCOUNT_ID' : null,
    !accessKeyId ? 'CLOUDFLARE_R2_ACCESS_KEY_ID' : null,
    !secretAccessKey ? 'CLOUDFLARE_R2_SECRET_ACCESS_KEY' : null,
    !bucketName ? 'CLOUDFLARE_R2_BUCKET_NAME' : null,
    !publicUrl ? 'CLOUDFLARE_R2_PUBLIC_URL' : null,
  ].filter(Boolean);

  if (missingR2.length > 0) {
    throw new Error(`R2_NOT_CONFIGURED: Variables serveur manquantes : ${missingR2.join(', ')}`);
  }

  const cleanedBase64 = fileBase64.replace(/^data:image\/[a-z+]+;base64,/i, '');
  const buffer = Buffer.from(cleanedBase64, 'base64');

  if (buffer.length <= 0 || buffer.length > MAX_AVATAR_BYTES) {
    throw new Error('IMAGE_TOO_LARGE');
  }

  if (!detectImageMagic(buffer, contentType)) {
    throw new Error('INVALID_IMAGE_MAGIC_BYTES');
  }

  const ext = contentType === 'image/webp' ? 'webp' : contentType === 'image/png' ? 'png' : 'jpg';
  const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  const objectKey = `avatars/${safeUserId}/avatar-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  const host = `${accountId}.r2.cloudflarestorage.com`;
  const endpoint = `https://${host}/${bucketName}/${objectKey}`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const region = 'auto';
  const service = 's3';
  const payloadHash = sha256Hex(buffer);

  const canonicalHeaders =
    `cache-control:public, max-age=31536000, immutable\n` +
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;

  const signedHeaders = 'cache-control;content-type;host;x-amz-content-sha256;x-amz-date';
  const canonicalRequest = [
    'PUT',
    `/${bucketName}/${objectKey}`,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const putRes = await fetch(endpoint, {
    method: 'PUT',
    headers: {
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Type': contentType,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: authorization,
    },
    body: new Uint8Array(buffer),
  });

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => '');
    const codeMatch = errText.match(/<Code>([^<]+)<\/Code>/i)?.[1];
    const msgMatch = errText.match(/<Message>([^<]+)<\/Message>/i)?.[1];
    const detail = [codeMatch, msgMatch].filter(Boolean).join(': ') || errText.slice(0, 140);
    throw new Error(`R2_UPLOAD_FAILED: Cloudflare R2 HTTP ${putRes.status}${detail ? ` (${detail})` : ''}`);
  }

  return {
    url: `${publicUrl}/${objectKey}`,
    key: objectKey,
    bytes: buffer.length,
  };
}
