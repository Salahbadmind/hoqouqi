import type { IncomingMessage, ServerResponse } from 'node:http';
import { uploadBufferToCloudflareR2, verifySupabaseUser } from '../server/r2Upload.ts';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    if (Buffer.concat(chunks).length > 1_000_000) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const authHeader =
      typeof req.headers.authorization === 'string'
        ? req.headers.authorization
        : undefined;

    const user = await verifySupabaseUser(authHeader);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized: valid Supabase session required.' });
      return;
    }

    const body = await readJsonBody(req);
    const fileBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64 : '';
    const contentType = typeof body.contentType === 'string' ? body.contentType : 'image/webp';

    if (!fileBase64) {
      res.status(400).json({ error: 'Missing fileBase64 image payload.' });
      return;
    }

    const result = await uploadBufferToCloudflareR2({
      userId: user.id,
      fileBase64,
      contentType,
    });

    res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload error';
    if (message.startsWith('R2_NOT_CONFIGURED:') || message.startsWith('SUPABASE_NOT_CONFIGURED:')) {
      res.status(503).json({
        error: message.replace(/^(R2_NOT_CONFIGURED|SUPABASE_NOT_CONFIGURED):\s*/, ''),
      });
      return;
    }
    if (message.startsWith('R2_UPLOAD_FAILED:')) {
      res.status(502).json({
        error: message.replace(/^R2_UPLOAD_FAILED:\s*/, ''),
      });
      return;
    }
    if (
      message === 'UNSUPPORTED_IMAGE_TYPE' ||
      message === 'IMAGE_TOO_LARGE' ||
      message === 'INVALID_IMAGE_MAGIC_BYTES' ||
      message === 'PAYLOAD_TOO_LARGE'
    ) {
      res.status(400).json({ error: message });
      return;
    }
    res.status(500).json({ error: 'Failed to upload profile image.' });
  }
}
